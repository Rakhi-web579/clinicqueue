create unique index if not exists tokens_booked_slot_uniq
  on public.tokens (clinic_id, slot_time)
  where type = 'booked' and status not in ('cancelled', 'no_show');
  create or replace function public.create_token(
  _clinic_id uuid,
  _patient_id uuid default null,
  _type public.token_type default 'walk_in',
  _slot_time timestamptz default null
)
returns public.tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := auth.uid();
  _target_patient uuid;
  _now_ist timestamp := now() at time zone 'Asia/Kolkata';
  _today date := (now() at time zone 'Asia/Kolkata')::date;
  _slot_ist timestamp;
  _clinic public.clinics;
  _next_no int;
  _row public.tokens;
begin
  -- 1. Must be logged in
  if _uid is null then
    raise exception 'You must be logged in.';
  end if;

  -- 2. Who is the token for?
  if _patient_id is null then
    _target_patient := public.my_patient_id();
    if _target_patient is null then
      raise exception 'Create your patient profile first.';
    end if;
  else
    if not exists (
      select 1 from public.clinic_staff
      where user_id = _uid and clinic_id = _clinic_id and role = 'receptionist'
    ) then
      raise exception 'Only reception can create tokens for other patients.';
    end if;
    if not exists (select 1 from public.patients where id = _patient_id) then
      raise exception 'Patient not found.';
    end if;
    _target_patient := _patient_id;
  end if;

  -- 3. Lock the clinic row and load its settings
  select * into _clinic from public.clinics where id = _clinic_id for update;
  if not found then
    raise exception 'Clinic not found.';
  end if;

  -- 4. Hours and slot rules
  if _type = 'walk_in' then
    if _now_ist::time < _clinic.opens_at or _now_ist::time >= _clinic.closes_at then
      raise exception 'The clinic is closed right now. Hours: % to %.',
        to_char(_today + _clinic.opens_at, 'HH12:MI AM'),
        to_char(_today + _clinic.closes_at, 'HH12:MI AM');
    end if;
  else
    if _slot_time is null or _slot_time <= now() then
      raise exception 'Choose a time slot in the future.';
    end if;
    _slot_ist := _slot_time at time zone 'Asia/Kolkata';
    if _slot_ist::date <> _today then
      raise exception 'You can only book slots for today.';
    end if;
    if _slot_ist < (_today + _clinic.opens_at)
       or _slot_ist + interval '15 minutes' > (_today + _clinic.closes_at) then
      raise exception 'That slot is outside clinic hours.';
    end if;
    if extract(minute from _slot_ist)::int % 15 <> 0
       or extract(second from _slot_ist) <> 0 then
      raise exception 'Slots are every 15 minutes.';
    end if;
    if exists (
      select 1 from public.tokens
      where clinic_id = _clinic_id and type = 'booked' and slot_time = _slot_time
        and status not in ('cancelled', 'no_show')
    ) then
      raise exception 'That slot was just taken. Please pick another.';
    end if;
  end if;

  -- 5. One active token per patient per day
  if exists (
    select 1 from public.tokens
    where clinic_id = _clinic_id
      and patient_id = _target_patient
      and token_date = _today
      and status in ('waiting', 'called', 'in_consult')
  ) then
    raise exception 'This patient already has an active token today.';
  end if;

  -- 6. Next number for today
  select coalesce(max(token_no), 0) + 1 into _next_no
  from public.tokens
  where clinic_id = _clinic_id and token_date = _today;

  -- 7. Save and return
  insert into public.tokens (clinic_id, patient_id, token_date, token_no, type, slot_time)
  values (
    _clinic_id, _target_patient, _today, _next_no, _type,
    case when _type = 'booked' then _slot_time else null end
  )
  returning * into _row;

  return _row;
end;
$$;

revoke all on function public.create_token(uuid, uuid, public.token_type, timestamptz) from public, anon;
grant execute on function public.create_token(uuid, uuid, public.token_type, timestamptz) to authenticated;
create or replace function public.get_available_slots(_clinic_id uuid)
returns table (slot timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select (g.ts at time zone 'Asia/Kolkata') as slot
  from public.clinics c,
  generate_series(
    (now() at time zone 'Asia/Kolkata')::date + c.opens_at,
    (now() at time zone 'Asia/Kolkata')::date + c.closes_at - interval '15 minutes',
    interval '15 minutes'
  ) as g(ts)
  where c.id = _clinic_id
    and (g.ts at time zone 'Asia/Kolkata') > now()
    and not exists (
      select 1 from public.tokens t
      where t.clinic_id = c.id
        and t.type = 'booked'
        and t.slot_time = (g.ts at time zone 'Asia/Kolkata')
        and t.status not in ('cancelled', 'no_show')
    )
  order by 1;
$$;

revoke all on function public.get_available_slots(uuid) from public, anon;
grant execute on function public.get_available_slots(uuid) to authenticated;