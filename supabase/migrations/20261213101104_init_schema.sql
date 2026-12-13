-- ===== Enums =====
create type token_type   as enum ('walk_in', 'booked');
create type token_status as enum
  ('waiting', 'called', 'in_consult', 'done', 'no_show', 'cancelled');
create type staff_role   as enum ('receptionist', 'doctor');

-- ===== clinics =====
create table clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  default_consult_minutes int not null default 8
    check (default_consult_minutes > 0),
  opens_at  time not null default '09:00',
  closes_at time not null default '17:00',
  created_at timestamptz not null default now()
);

-- ===== patients =====
create table patients (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  phone text,
  dob date,
  gender text check (gender in ('male', 'female', 'other')),
  created_at timestamptz not null default now()
);

-- ===== clinic_staff (who works where, and as what) =====
create table clinic_staff (
  user_id   uuid not null references auth.users(id) on delete cascade,
  clinic_id uuid not null references clinics(id)    on delete cascade,
  role staff_role not null,
  primary key (user_id, clinic_id)
);

-- ===== tokens =====
create table tokens (
  id uuid primary key default gen_random_uuid(),
  clinic_id  uuid not null references clinics(id)  on delete cascade,
  patient_id uuid not null references patients(id) on delete restrict,
  token_date date not null
    default ((now() at time zone 'Asia/Kolkata')::date),
  token_no int not null check (token_no > 0),
  type token_type not null,
  slot_time timestamptz,
  status token_status not null default 'waiting',
  created_at timestamptz not null default now(),
  called_at  timestamptz,
  unique (clinic_id, token_date, token_no),
  check (type = 'walk_in' or slot_time is not null)
);

-- ===== visits =====
create table visits (
  id uuid primary key default gen_random_uuid(),
  token_id   uuid not null unique references tokens(id)   on delete cascade,
  patient_id uuid not null references patients(id)         on delete restrict,
  clinic_id  uuid not null references clinics(id)          on delete cascade,
  doctor_id  uuid not null references auth.users(id),
  started_at timestamptz not null default now(),
  ended_at   timestamptz,
  duration_min numeric(6,2) generated always as
    (extract(epoch from (ended_at - started_at)) / 60) stored,
  notes text,
  check (ended_at is null or ended_at >= started_at)
);

-- ===== Indexes =====
create index tokens_queue_idx on tokens (clinic_id, token_date, status);
create index tokens_patient_idx on tokens (patient_id);
create index visits_patient_idx on visits (patient_id, started_at desc);
create index visits_recent_idx on visits (clinic_id, ended_at desc)
  where ended_at is not null;

-- ===== Lock everything down (policies come on Day 4) =====
alter table clinics      enable row level security;
alter table patients     enable row level security;
alter table clinic_staff enable row level security;
alter table tokens       enable row level security;
alter table visits       enable row level security;