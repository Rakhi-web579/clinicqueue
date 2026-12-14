-- Let the API roles use the public schema
grant usage on schema public to anon, authenticated;

-- Table privileges. RLS policies still decide which rows are visible.
grant select on public.clinics to anon, authenticated;
grant update on public.clinics to authenticated;

grant select on public.clinic_staff to authenticated;

grant select, insert, update on public.patients to authenticated;

grant select, update on public.tokens to authenticated;

grant select, insert, update on public.visits to authenticated;

-- Helper functions used inside policies
grant execute on function public.is_clinic_staff(uuid) to authenticated;
grant execute on function public.is_clinic_doctor(uuid) to authenticated;
grant execute on function public.is_receptionist() to authenticated;
grant execute on function public.my_patient_id() to authenticated;