-- Claims: approving one needs the total of approved time units (UT), set by the importer.
-- The value exists only while the claim is approved.

alter table public.claims
  add column approved_time_units numeric(8, 2) check (approved_time_units > 0);

create or replace function private.claims_guard()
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
        raise exception 'Only dealer accounts can create claims';
      end if;
    end if;
    new.claim_no := null;
    new.submitted_at := null;
    new.status_note := null;
    new.status_changed_at := null;
    new.approved_time_units := null;
  else
    new.dealer_id := old.dealer_id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.claim_no := old.claim_no;
    new.submitted_at := old.submitted_at;
    new.status_changed_at := old.status_changed_at;

    -- A dealer never decides the outcome: the note and the approved time units stay as the
    -- importer wrote them, and any edit of a submitted claim puts it back in the importer's queue.
    if uid is not null and not private.is_importer() then
      new.status_note := old.status_note;
      new.approved_time_units := old.approved_time_units;
      if old.status <> 'draft' then
        new.status := 'pending';
      end if;
    end if;

    if old.status <> 'draft' and new.status = 'draft' then
      raise exception 'A submitted claim cannot go back to draft';
    end if;
    if new.status is distinct from old.status then
      new.status_changed_at := now();
    end if;
    new.updated_at := now();
  end if;

  if new.status <> 'approved' then
    new.approved_time_units := null;
  elsif new.approved_time_units is null and (tg_op = 'INSERT' or old.status <> 'approved') then
    -- Claims approved before this rule keep working; a new approval needs the value.
    raise exception 'Approving a claim needs the approved time units';
  end if;

  -- Number the claim the first time it is submitted.
  if new.status <> 'draft' and new.claim_no is null then
    new.claim_no := 'WC' || to_char(now(), 'YYYY') || '-'
      || lpad(nextval('private.claim_no_seq')::text, 5, '0');
    new.submitted_at := now();
  end if;

  return new;
end;
$$;
