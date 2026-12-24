# ClinicQueue

Live OPD queue and appointment system for small clinics.

## The problem

Patients at small clinics wait for hours with no idea of their turn, and clinics
run on paper registers. ClinicQueue moves the register into a database and shows
each patient a live "about X min" wait estimate on their phone.

## Features

- [x] Database schema with Row Level Security enabled
- [x] Auth for three roles: patient, receptionist, doctor
- [x] Book a slot or take a walk-in token
- [x] Receptionist dashboard (check-in, no-show, cancel)
- [x] Doctor view (call next, start, finish, notes, break mode)
- [x] Patient can cancel a waiting token; clinic hours and break notices
- [x] Live wait-time estimate from recent consultation durations
- [x] Realtime updates with Supabase Realtime
- [x] Patient visit history
- [x] Public "now serving" screen for the clinic wall
- [x] Security review (role attack tests, function lockdown)
- [ ] Automated tests for concurrency-sensitive paths
- [ ] Installable PWA
- [ ] Deployed demo

## Screenshots

_Add screenshots here later (docs/screenshots/)._

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Supabase (PostgreSQL, Auth, Realtime) |
| Validation | Zod |
| Security | Postgres Row Level Security, least-privilege grants |
| Hosting | Vercel (frontend), Supabase Cloud (backend) |

## How it works

### Queue rules

- A token goes through: `waiting` -> `called` -> `in_consult` -> `done`
  (or `no_show` / `cancelled`).
- Patients are served in order of `queue_key`, which is the later of the booked
  slot time and the check-in time. A booked patient who arrives late joins the
  queue at their arrival time.
- One active token per patient per day. A booked slot can only be taken once.

### Wait-time estimate

```
estimated_wait = patients_ahead x average consultation length
```

The average is calculated inside Postgres (`clinic_avg_consult_minutes`):

1. Take the clinic's last 20 finished consultations.
2. Ignore outliers: only durations between 1 and 90 minutes count.
3. Weighted average, so recent consultations count more.
4. With fewer than 3 usable visits, fall back to the clinic's
   `default_consult_minutes`.

`visits.duration_min` is a generated column, so the database computes each
duration itself.

### Realtime without leaking data

Row Level Security means a patient can only read their own token, so they cannot
receive other patients' changes directly. Instead, a trigger bumps a
`queue_version` counter on the `clinics` row whenever any token is created or
changes status. Every signed-in browser subscribes to changes on `clinics` and
refreshes its data. The counter carries no private information.

### Public "now serving" board

`/board/<clinic id>` needs no login. It calls a single function,
`public_queue_board`, which returns only token numbers and counts, never names
or phone numbers. All patient tables stay closed to anonymous users. The board
refreshes every 5 seconds.

### Concurrency

Race conditions are handled in the database, not in the browser:

- `create_token` locks the clinic row, so two simultaneous requests cannot get
  the same token number.
- A partial unique index stops two patients booking the same slot.
- `doctor_call_next` uses an advisory lock plus `for update skip locked`, so a
  double-click or two sessions cannot call the same patient twice.

Scripts in `scripts/` fire parallel requests to prove these guarantees:

```bash
node --env-file=.env.local scripts/concurrency-test.mjs
node --env-file=.env.local scripts/slot-race-test.mjs
node --env-file=.env.local scripts/call-next-race.mjs
```

## Security

- Row Level Security is enabled on every table.
- Tables are write-protected: `tokens`, `visits` and `clinics` cannot be changed
  with direct updates. All writes go through `security definer` functions that
  check the caller's role first (`create_token`, `reception_update_token`,
  `doctor_call_next`, `doctor_update_token`, `patient_cancel_token`,
  `doctor_set_break`).
- Every function sets `search_path = ''` and treats unknown (NULL) checks as
  "no access".
- Function execute rights are revoked from everyone by default. The only
  function callable without login is `public_queue_board`.
- Secrets: `.env.local` is git-ignored, the service role key is never used in
  the app, and `.env.example` holds placeholders only.
- Inputs are validated with Zod on the server before reaching the database.

The Supabase Security Advisor reports 0 errors. Its remaining warnings concern
`security definer` functions callable by signed-in users. This is intentional:
those functions are the app's write API and each verifies the caller's role.

Tested by impersonating each role in SQL: patients cannot read other patients'
tokens, update tokens or visits, or call doctor functions; receptionists cannot
call doctor functions; doctors cannot update clinics directly; anonymous users
cannot read any patient table.

## Database design

| Table | Purpose |
|---|---|
| `clinics` | One row per clinic: hours, default consult time, break flag, queue version |
| `patients` | Patient details; may exist without a login (walk-ins) |
| `clinic_staff` | Links a login user to a clinic as receptionist or doctor |
| `tokens` | Queue entries; unique per clinic, per day, per token number |
| `visits` | The actual consultation with start, end, duration and notes |

Key decisions:

- UUID primary keys, so health-related IDs cannot be guessed.
- `timestamptz` everywhere, with display in `Asia/Kolkata`, to avoid time zone bugs.
- Unique constraint on `(clinic_id, token_date, token_no)` prevents duplicate tokens.
- Roles come from the `clinic_staff` table; a user with no row is a patient.

_ER diagram: add an image here later (docs/er-diagram.png)._

## Getting started

### Prerequisites

- Node.js (LTS) and npm
- A free Supabase account


## Testing

```bash
npm run test:unit   # validation tests, no database needed
npm run test:db     # security rules, needs .env.test.local with test accounts
npm run test:race   # concurrency scripts (token numbers, slot booking, call next)
```

### Setup

```bash
git clone git@github.com:YOUR_USERNAME/clinicqueue.git
cd clinicqueue
npm install
cp .env.example .env.local
```

Fill in `.env.local` with your Supabase project values
(Project Settings, API):

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Apply the database migrations to your Supabase project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --remote
```

Start the app:

```bash
npm run dev
```

Open http://localhost:3000.

### Create a clinic and staff accounts

1. In the `clinics` table, insert one clinic (name, address, opening hours).
2. Sign up three accounts in the app (patient, receptionist, doctor).
3. Make the staff accounts staff by adding rows in the SQL Editor:

```sql
insert into clinic_staff (user_id, clinic_id, role)
values (
  (select id from auth.users where email = 'doctor@example.com'),
  'YOUR_CLINIC_ID',
  'doctor'
);
```

Use `'receptionist'` for the receptionist account.

### Try it with three windows

Browsers share one login per address, so use separate logins:

| Window | Address | Account |
|---|---|---|
| Normal window | `http://localhost:3000/doctor` | doctor |
| Normal window | `http://127.0.0.1:3000/patient` | patient |
| Private window | `http://localhost:3000/reception` | receptionist |

The public board is at `http://localhost:3000/board/YOUR_CLINIC_ID`.

## Project structure

```
app/               pages and layouts (Next.js App Router)
  patient/         token, booking, cancel, visit history
  reception/       walk-ins, live queue, check-in
  doctor/          call next, consultation, break mode
  board/           public "now serving" screen
components/        UI and client components
lib/auth/          role lookup and route guards
lib/supabase/      Supabase browser and server clients
lib/validators/    Zod schemas
scripts/           concurrency tests
supabase/          migrations
types/             generated database types
proxy.ts           session refresh and route protection
```
## Screenshots

| Patient | Reception |
|---|---|
| ![Patient](docs/screenshots/patient.png) | ![Reception](docs/screenshots/reception.png) |

| Doctor | Now serving board |
|---|---|
| ![Doctor](docs/screenshots/doctor.png) | ![Display](docs/screenshots/display.png) |

## Roadmap

- Automated tests, installable PWA, deployed demo.
- Planned extras: SMS alerts, multi-doctor queues, analytics, Hindi UI.

## License

MIT