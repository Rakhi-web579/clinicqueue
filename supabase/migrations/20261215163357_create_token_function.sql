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
  _today date := (now() at time zone 'Asia/Kolkata')::date;
  _next_no int;
  _row public.tokens;
begin
  -- 1. Must be logged in
  if _uid is null then
    raise exception 'You must be logged in.';
  end if;

  -- 2. Decide who the token is for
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

  -- 3. Booked tokens need a future slot
  if _type = 'booked' and (_slot_time is null or _slot_time <= now()) then
    raise exception 'Choose a time slot in the future.';
  end if;

  -- 4. Lock this clinic so only one token is created at a time
  perform 1 from public.clinics where id = _clinic_id for update;
  if not found then
    raise exception 'Clinic not found.';
  end if;

  -- 5. No double tokens for the same patient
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
  values (_clinic_id, _target_patient, _today, _next_no, _type, _slot_time)
  returning * into _row;

  return _row;
end;
$$;

-- Only logged-in users may call it
revoke all on function public.create_token(uuid, uuid, public.token_type, timestamptz) from public, anon;
grant execute on function public.create_token(uuid, uuid, public.token_type, timestamptz) to authenticated;