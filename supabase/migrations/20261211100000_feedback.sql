-- Anonymous dealer feedback. Nothing identifies the sender: no account, no dealer, and only
-- the day it was sent (a timestamp could be matched against sign-in times).
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  message text not null check (length(btrim(message)) between 1 and 4000),
  created_on date not null default current_date
);

create index feedback_created_on_idx on public.feedback (created_on desc);

grant select, insert, delete on public.feedback to authenticated;
grant all on public.feedback to service_role;

alter table public.feedback enable row level security;

-- Dealers write and cannot read back, not even their own messages.
create policy "feedback: dealers send"
on public.feedback for insert to authenticated
with check (not (select private.is_importer()));

create policy "feedback: importer reads"
on public.feedback for select to authenticated
using ((select private.is_importer()));

create policy "feedback: importer deletes"
on public.feedback for delete to authenticated
using ((select private.is_importer()));
