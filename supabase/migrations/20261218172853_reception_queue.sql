-- When the patient actually arrived. Empty = booked but not here yet.
alter table public.tokens
  add column if not exists checked_in_at timestamptz;

-- Sort key for the live queue: the later of slot time and arrival time.
alter table public.tokens
  add column if not exists queue_key timestamptz
  generated always as (
    greatest(coalesce(slot_time, checked_in_at), checked_in_at)
  ) stored;

-- Existing walk-in tokens count as arrived when they were created.
update public.tokens
set checked_in_at = created_at
where type = 'walk_in' and checked_in_at is null;

-- Fast "today's live queue" lookups.
create index if not exists tokens_queue_key_idx
  on public.tokens (clinic_id, token_date, queue_key)
  where status in ('waiting', 'called', 'in_consult');
  create or replace function public.set_walkin_checkin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type = 'walk_in' and new.checked_in_at is null then
    new.checked_in_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists tokens_set_checkin on public.tokens;

create trigger tokens_set_checkin
  before insert on public.tokens
  for each row
  execute function public.set_walkin_checkin();create or replace function public.reception_update_token(
  _token_id uuid,
  _action text
)
returns public.tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := auth.uid();
  _t public.tokens;
begin
  if _uid is null then
    raise exception 'You must be logged in.';
  end if;

  -- Lock this token so two people cannot change it at the same instant
  select * into _t from public.tokens where id = _token_id for update;
  if not found then
    raise exception 'Token not found.';
  end if;

  -- Only a receptionist of THIS token's clinic may continue
  if not exists (
    select 1 from public.clinic_staff
    where user_id = _uid
      and clinic_id = _t.clinic_id
      and role = 'receptionist'
  ) then
    raise exception 'Only reception can do this.';
  end if;

  if _action = 'check_in' then
    if _t.status <> 'waiting' or _t.checked_in_at is not null then
      raise exception 'This token cannot be checked in.';
    end if;
    update public.tokens set checked_in_at = now()
    where id = _token_id returning * into _t;

  elsif _action = 'no_show' then
    if _t.status not in ('waiting', 'called') then
      raise exception 'Only waiting or called tokens can be marked no-show.';
    end if;
    update public.tokens set status = 'no_show'
    where id = _token_id returning * into _t;

  elsif _action = 'cancel' then
    if _t.status <> 'waiting' then
      raise exception 'Only waiting tokens can be cancelled.';
    end if;
    update public.tokens set status = 'cancelled'
    where id = _token_id returning * into _t;

  else
    raise exception 'Unknown action.';
  end if;

  return _t;
end;
$$;

revoke all on function public.reception_update_token(uuid, text) from public, anon;
grant execute on function public.reception_update_token(uuid, text) to authenticated;

revoke update on public.tokens from authenticated;

drop policy if exists "tokens: staff update clinic tokens" on public.tokens;