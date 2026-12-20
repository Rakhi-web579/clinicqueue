alter table public.tokens
  add column if not exists called_by uuid references auth.users(id) on delete set null;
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

  -- Only a doctor of THIS clinic
  if not exists (
    select 1 from public.clinic_staff
    where user_id = _uid and clinic_id = _clinic_id and role = 'doctor'
  ) then
    raise exception 'Only doctors of this clinic can do this.';
  end if;

  -- Make this doctor's own requests run one at a time (stops double clicks)
  perform pg_advisory_xact_lock(hashtextextended(_uid::text, 0));

  -- One patient at a time
  if exists (
    select 1 from public.tokens
    where clinic_id = _clinic_id
      and called_by = _uid
      and token_date = _today
      and status in ('called', 'in_consult')
  ) then
    raise exception 'Finish your current patient first.';
  end if;

  -- Pick the next arrived patient. If another doctor is grabbing a row right now, skip it.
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
create or replace function public.doctor_update_token(
  _token_id uuid,
  _action text,
  _notes text default null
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

  -- Lock the token so reception and the doctor cannot change it at the same instant
  select * into _t from public.tokens where id = _token_id for update;
  if not found then
    raise exception 'Token not found.';
  end if;

  if not exists (
    select 1 from public.clinic_staff
    where user_id = _uid and clinic_id = _t.clinic_id and role = 'doctor'
  ) then
    raise exception 'Only doctors of this clinic can do this.';
  end if;

  -- You can only act on the patient YOU called
  if _t.called_by is distinct from _uid then
    raise exception 'This patient was not called by you.';
  end if;

  if _notes is not null and char_length(_notes) > 2000 then
    raise exception 'Notes are too long (2000 characters maximum).';
  end if;

  if _action = 'start' then
    if _t.status <> 'called' then
      raise exception 'Only a called patient can be started.';
    end if;

    update public.tokens set status = 'in_consult'
    where id = _token_id returning * into _t;

    insert into public.visits (token_id, patient_id, clinic_id, doctor_id)
    values (_t.id, _t.patient_id, _t.clinic_id, _uid);

  elsif _action = 'finish' then
    if _t.status <> 'in_consult' then
      raise exception 'Only a consultation in progress can be finished.';
    end if;

    update public.visits
    set ended_at = now(), notes = nullif(trim(_notes), '')
    where token_id = _t.id and ended_at is null;
    if not found then
      raise exception 'No visit in progress for this token.';
    end if;

    update public.tokens set status = 'done'
    where id = _token_id returning * into _t;

  elsif _action = 'no_show' then
    if _t.status <> 'called' then
      raise exception 'Only a called patient can be marked as not here.';
    end if;

    update public.tokens set status = 'no_show'
    where id = _token_id returning * into _t;

  else
    raise exception 'Unknown action.';
  end if;

  return _t;
end;
$$;

revoke all on function public.doctor_update_token(uuid, text, text) from public, anon;
grant execute on function public.doctor_update_token(uuid, text, text) to authenticated;
revoke insert, update on public.visits from authenticated;

drop policy if exists "visits: doctors create visits" on public.visits;
drop policy if exists "visits: doctors update own visits" on public.visits;