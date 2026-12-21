-- 1. Average consultation length for a clinic, in minutes.
create or replace function public.clinic_avg_consult_minutes(p_clinic_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  with recent as (
    select v.duration_min,
           row_number() over (order by v.ended_at desc) as rn
    from public.visits v
    join public.tokens t on t.id = v.token_id
    where t.clinic_id = p_clinic_id
      and v.ended_at is not null
      and v.duration_min between 1 and 90      -- ignore test clicks and forgotten sessions
    order by v.ended_at desc
    limit 20
  ),
  stats as (
    select count(*) as n,
           sum(duration_min * (21 - rn)) / nullif(sum(21 - rn), 0) as wavg
    from recent
  )
  select case
           when s.n >= 3 then round(s.wavg, 1)
           else c.default_consult_minutes::numeric
         end
  from stats s
  cross join public.clinics c
  where c.id = p_clinic_id;
$$;

-- 2. What a patient sees: people ahead and estimated wait for one token.
create or replace function public.patient_queue_info(p_token_id uuid)
returns table (people_ahead int, avg_minutes numeric, est_minutes int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t public.tokens%rowtype;
  v_ahead int;
  v_avg numeric;
begin
  select * into t from public.tokens where id = p_token_id;
  if not found then
    raise exception 'Token not found';
  end if;

  if not (t.patient_id = public.my_patient_id()
          or public.is_clinic_staff(t.clinic_id)) then
    raise exception 'Not allowed';
  end if;

  v_avg := public.clinic_avg_consult_minutes(t.clinic_id);

  -- Already called or being seen: nobody is ahead.
  if t.status <> 'waiting' then
    return query select 0, v_avg, 0;
    return;
  end if;

  select count(*) into v_ahead
  from public.tokens x
  where x.clinic_id = t.clinic_id
    and (x.queue_key at time zone 'Asia/Kolkata')::date
        = (now() at time zone 'Asia/Kolkata')::date
    and (
      (x.status = 'waiting' and x.queue_key < t.queue_key)
      or x.status in ('called', 'in_consult')   -- the patient inside counts too
    );

  return query select v_ahead, v_avg, ceil(v_ahead * v_avg)::int;
end;
$$;

-- 3. Only logged-in users may call them.
revoke all on function public.clinic_avg_consult_minutes(uuid) from public;
revoke all on function public.patient_queue_info(uuid) from public;
grant execute on function public.clinic_avg_consult_minutes(uuid) to authenticated;
grant execute on function public.patient_queue_info(uuid) to authenticated;