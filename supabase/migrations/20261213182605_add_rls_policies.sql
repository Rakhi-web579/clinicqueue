alter table patients
  add column if not exists created_by uuid references auth.users(id) on delete set null
  default auth.uid();
  create or replace function public.is_clinic_staff(_clinic_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.clinic_staff
    where user_id = (select auth.uid()) and clinic_id = _clinic_id
  );
$$;

create or replace function public.is_clinic_doctor(_clinic_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.clinic_staff
    where user_id = (select auth.uid()) and clinic_id = _clinic_id and role = 'doctor'
  );
$$;

create or replace function public.is_receptionist()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.clinic_staff
    where user_id = (select auth.uid()) and role = 'receptionist'
  );
$$;

create or replace function public.my_patient_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.patients
  where auth_user_id = (select auth.uid())
  limit 1;
$$;
drop policy if exists "clinics are readable by everyone" on clinics;
drop policy if exists "staff can update their clinic" on clinics;
drop policy if exists "users read their own staff rows" on clinic_staff;
drop policy if exists "patients: read own, created, or clinic patients" on patients;
drop policy if exists "patients: create own record" on patients;
drop policy if exists "patients: receptionists register walk-ins" on patients;
drop policy if exists "patients: update own record" on patients;
drop policy if exists "tokens: read own or clinic tokens" on tokens;
drop policy if exists "tokens: staff update clinic tokens" on tokens;
drop policy if exists "visits: read own or clinic visits" on visits;
drop policy if exists "visits: doctors create visits" on visits;
drop policy if exists "visits: doctors update own visits" on visits;

create policy "clinics are readable by everyone"
  on clinics for select
  to anon, authenticated
  using (true);

create policy "staff can update their clinic"
  on clinics for update
  to authenticated
  using (public.is_clinic_staff(id))
  with check (public.is_clinic_staff(id));
  create policy "users read their own staff rows"
  on clinic_staff for select
  to authenticated
  using (user_id = (select auth.uid()));
  create policy "patients: read own, created, or clinic patients"
  on patients for select
  to authenticated
  using (
    auth_user_id = (select auth.uid())
    or created_by = (select auth.uid())
    or exists (
      select 1 from tokens t
      where t.patient_id = patients.id
        and public.is_clinic_staff(t.clinic_id)
    )
  );

create policy "patients: create own record"
  on patients for insert
  to authenticated
  with check (auth_user_id = (select auth.uid()));

create policy "patients: receptionists register walk-ins"
  on patients for insert
  to authenticated
  with check (auth_user_id is null and public.is_receptionist());

create policy "patients: update own record"
  on patients for update
  to authenticated
  using (auth_user_id = (select auth.uid()))
  with check (auth_user_id = (select auth.uid()));
  create policy "tokens: read own or clinic tokens"
  on tokens for select
  to authenticated
  using (
    patient_id = public.my_patient_id()
    or public.is_clinic_staff(clinic_id)
  );

create policy "tokens: staff update clinic tokens"
  on tokens for update
  to authenticated
  using (public.is_clinic_staff(clinic_id))
  with check (public.is_clinic_staff(clinic_id));
  create policy "visits: read own or clinic visits"
  on visits for select
  to authenticated
  using (
    patient_id = public.my_patient_id()
    or public.is_clinic_staff(clinic_id)
  );

create policy "visits: doctors create visits"
  on visits for insert
  to authenticated
  with check (
    public.is_clinic_doctor(clinic_id)
    and doctor_id = (select auth.uid())
  );

create policy "visits: doctors update own visits"
  on visits for update
  to authenticated
  using (
    public.is_clinic_doctor(clinic_id)
    and doctor_id = (select auth.uid())
  )
  with check (
    public.is_clinic_doctor(clinic_id)
    and doctor_id = (select auth.uid())
  );