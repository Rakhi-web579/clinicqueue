-- 1. A counter that changes whenever the queue changes
alter table public.clinics
  add column if not exists queue_version bigint not null default 0;

-- 2. Trigger function: bump the counter
create or replace function public.bump_queue_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.clinics
  set queue_version = queue_version + 1
  where id = new.clinic_id;
  return null;
end;
$$;

revoke all on function public.bump_queue_version() from public;

-- 3. Fire it on new tokens and on status changes
drop trigger if exists tokens_bump_version on public.tokens;
create trigger tokens_bump_version
after insert or update of status on public.tokens
for each row execute function public.bump_queue_version();

-- 4. Tell Realtime to broadcast changes to clinics
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'clinics'
  ) then
    alter publication supabase_realtime add table public.clinics;
  end if;
end $$;