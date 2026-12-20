alter table public.clinics
  add column if not exists queue_paused boolean not null default false;
  create or replace function public.patient_cancel_token(_token_id uuid)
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

  select * into _t from public.tokens where id = _token_id for update;
  if not found then
    raise exception 'Token not found.';
  end if;

  if _t.patient_id is distinct from public.my_patient_id() then
    raise exception 'This is not your token.';
  end if;

  if _t.status <> 'waiting' then
    raise exception 'Only a waiting token can be cancelled.';
  end if;

  update public.tokens set status = 'cancelled'
  where id = _token_id returning * into _t;

  return _t;
end;
$$;

revoke all on function public.patient_cancel_token(uuid) from public, anon;
grant execute on function public.patient_cancel_token(uuid) to authenticated;
create or replace function public.doctor_set_break(_clinic_id uuid, _paused boolean)
returns public.clinics
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := auth.uid();
  _c public.clinics;
begin
  if _uid is null then
    raise exception 'You must be logged in.';
  end if;

  if not exists (
    select 1 from public.clinic_staff
    where user_id = _uid and clinic_id = _clinic_id and role = 'doctor'
  ) then
    raise exception 'Only doctors of this clinic can do this.';
  end if;

  update public.clinics set queue_paused = _paused
  where id = _clinic_id returning * into _c;

  return _c;
end;
$$;

revoke all on function public.doctor_set_break(uuid, boolean) from public, anon;
grant execute on function public.doctor_set_break(uuid, boolean) to authenticated;

-- Least privilege: clinics change only through functions now
revoke update on public.clinics from authenticated;
drop policy if exists "staff can update their clinic" on public.clinics;
create or replace function public.doctor_call_next(_clinic_id uuid)
returns public.tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := auth.uid();
  _today date := (now() at time zone 'Asia/Kolkata')::date;
  _t public.tokens;
begin
  if _uid is null then
    raise exception 'You must be logged in.';
  end if;

  if not exists (
    select 1 from public.clinic_staff
    where user_id = _uid and clinic_id = _clinic_id and role = 'doctor'
  ) then
    raise exception 'Only doctors of this clinic can do this.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(_uid::text, 0));

  -- NEW: no calling while the queue is paused
  if exists (
    select 1 from public.clinics where id = _clinic_id and queue_paused
  ) then
    raise exception 'The queue is paused. End the break to call patients.';
  end if;

  if exists (
    select 1 from public.tokens
    where clinic_id = _clinic_id
      and called_by = _uid
      and token_date = _today
      and status in ('called', 'in_consult')
  ) then
    raise exception 'Finish your current patient first.';
  end if;

  select * into _t
  from public.tokens
  where clinic_id = _clinic_id
    and token_date = _today
    and status = 'waiting'
    and checked_in_at is not null
  order by queue_key, token_no
  limit 1
  for update skip locked;

  if not found then
    raise exception 'Nobody is waiting.';
  end if;

  update public.tokens
  set status = 'called', called_at = now(), called_by = _uid
  where id = _t.id
  returning * into _t;

  return _t;
end;
$$;

revoke all on function public.doctor_call_next(uuid) from public, anon;
grant execute on function public.doctor_call_next(uuid) to authenticated;