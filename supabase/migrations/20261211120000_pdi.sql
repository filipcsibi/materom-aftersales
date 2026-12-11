-- PDI checklists: one sheet per vehicle (VIN), filled in by the dealer.
-- The importer sees a sheet once it is finalized and can send it back for changes.

create table public.pdi_checklists (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete restrict,
  created_by uuid not null references public.profiles (id) on delete restrict,
  -- draft: only the dealer sees it; submitted: locked; reopened: sent back by the importer.
  status text not null default 'draft' check (status in ('draft', 'submitted', 'reopened')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,

  vin text not null unique check (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  model text,
  production_date date,
  mileage integer check (mileage >= 0),
  inspection_date date,
  inspection_types text[] not null default '{}'
    check (inspection_types <@ array['port', 'intrare', 'iesire', 'livrare']),
  -- Item number on the sheet → 'pass' | 'fail'; unmarked items are absent.
  results jsonb not null default '{}'::jsonb check (jsonb_typeof(results) = 'object'),
  -- tire_fl … torque_rr: tyre pressure (bar) and wheel bolt torque (N·m).
  measurements jsonb not null default '{}'::jsonb check (jsonb_typeof(measurements) = 'object'),
  -- [{ description, result }]
  defects jsonb not null default '[]'::jsonb check (jsonb_typeof(defects) = 'array'),
  receipt_inspector text,
  receipt_date date,
  delivery_inspector text,
  delivery_date date
);

create index pdi_checklists_dealer_id_idx on public.pdi_checklists (dealer_id);
create index pdi_checklists_created_by_idx on public.pdi_checklists (created_by);
create index pdi_checklists_status_idx on public.pdi_checklists (status);

create function private.pdi_checklists_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    if uid is not null then
      new.created_by := uid;
      new.dealer_id := private.my_dealer_id();
      if new.dealer_id is null then
        raise exception 'Only dealer accounts can create PDI checklists';
      end if;
    end if;
    new.submitted_at := null;
  else
    new.dealer_id := old.dealer_id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.submitted_at := old.submitted_at;
    if old.status <> 'draft' and new.status = 'draft' then
      raise exception 'A finalized PDI checklist cannot go back to draft';
    end if;
    new.updated_at := now();
  end if;

  if new.status = 'submitted' and (tg_op = 'INSERT' or old.status <> 'submitted') then
    new.submitted_at := now();
  end if;

  return new;
end;
$$;

revoke execute on function private.pdi_checklists_guard() from public;

create trigger pdi_checklists_guard
before insert or update on public.pdi_checklists
for each row execute function private.pdi_checklists_guard();

grant select, insert, update, delete on public.pdi_checklists to authenticated;
grant all on public.pdi_checklists to service_role;

alter table public.pdi_checklists enable row level security;

create policy "pdi: dealer reads own, importer reads finalized"
on public.pdi_checklists for select to authenticated
using (
  dealer_id = (select private.my_dealer_id())
  or ((select private.is_importer()) and status <> 'draft')
);

create policy "pdi: dealer creates"
on public.pdi_checklists for insert to authenticated
with check (dealer_id = (select private.my_dealer_id()) and status in ('draft', 'submitted'));

create policy "pdi: dealer edits until finalized"
on public.pdi_checklists for update to authenticated
using (dealer_id = (select private.my_dealer_id()) and status in ('draft', 'reopened'))
with check (dealer_id = (select private.my_dealer_id()));

-- The importer only sends a finalized sheet back; it stays visible to both as 'reopened'.
create policy "pdi: importer reopens"
on public.pdi_checklists for update to authenticated
using ((select private.is_importer()) and status = 'submitted')
with check ((select private.is_importer()) and status in ('submitted', 'reopened'));

create policy "pdi: dealer deletes drafts"
on public.pdi_checklists for delete to authenticated
using (dealer_id = (select private.my_dealer_id()) and status = 'draft');
