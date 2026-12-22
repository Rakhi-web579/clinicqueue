create or replace function public.public_queue_board(p_clinic_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'clinic_name', c.name,
    'paused', c.queue_paused,
    'now_serving', (
      select coalesce(jsonb_agg(t.token_no order by t.called_at), '[]'::jsonb)
      from public.tokens t
      where t.clinic_id = c.id
        and t.token_date = td.d
        and t.status in ('called', 'in_consult')
    ),
    'next_up', (
      select coalesce(jsonb_agg(x.token_no order by x.queue_key, x.token_no), '[]'::jsonb)
      from (
        select t.token_no, t.queue_key
        from public.tokens t
        where t.clinic_id = c.id
          and t.token_date = td.d
          and t.status = 'waiting'
          and t.checked_in_at is not null
        order by t.queue_key, t.token_no
        limit 5
      ) x
    ),
    'waiting_count', (
      select count(*)
      from public.tokens t
      where t.clinic_id = c.id
        and t.token_date = td.d
        and t.status = 'waiting'
        and t.checked_in_at is not null
    )
  )
  from public.clinics c
  cross join (select (now() at time zone 'Asia/Kolkata')::date as d) td
  where c.id = p_clinic_id;
$$;

revoke all on function public.public_queue_board(uuid) from public;
grant execute on function public.public_queue_board(uuid) to anon, authenticated;