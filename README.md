# ClinicQueue

Live OPD queue and appointment system for small clinics.

## The problem

Patients at small clinics wait for hours with no idea of their turn, and clinics
run on paper registers. ClinicQueue moves the register into a database and shows
each patient a live "your turn in ~X min" estimate on their phone.

## Features

- [x] Database schema with Row Level Security enabled
- [ ] Auth for three roles: patient, receptionist, doctor
- [ ] Book a slot or take a walk-in token
- [ ] Receptionist dashboard (check-in, no-show, cancel)
- [ ] Doctor view (call next, start, done)
- [ ] Live wait-time estimate from recent consultation durations
- [ ] Realtime updates with Supabase Realtime
- [ ] Patient visit history
- [ ] Public "now serving" screen

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Supabase (PostgreSQL, Auth, Realtime) |
| Security | Postgres Row Level Security |
| Hosting | Vercel (frontend), Supabase Cloud (backend) |

## How the wait estimate works

```
estimated_wait = patients_ahead x average duration of recent consultations
```

The duration of each consultation is stored in `visits.duration_min`, a
generated column calculated by the database. If there is no recent data, the
clinic's default consultation time is used.

## Database design

| Table | Purpose |
|---|---|
| `clinics` | One row per clinic, with opening hours and default consult time |
| `patients` | Patient details; may exist without a login (walk-ins) |
| `clinic_staff` | Links a login user to a clinic as receptionist or doctor |
| `tokens` | Queue entries; unique per clinic, per day, per token number |
| `visits` | The actual consultation with start and end times |

Key decisions:

- UUID primary keys, so health-related IDs cannot be guessed.
- `timestamptz` everywhere, to avoid time zone bugs.
- Unique constraint on `(clinic_id, token_date, token_no)` prevents duplicate tokens.
- Row Level Security is enabled on every table.

_ER diagram: add an image here later (docs/er-diagram.png)._

## Getting started

### Prerequisites

- Node.js (LTS) and npm
- A free Supabase account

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

## Project structure

```
app/               pages and layouts (Next.js App Router)
components/ui/     shadcn/ui components
lib/supabase/      Supabase browser and server clients
supabase/          migrations and seed data
types/             generated database types
```

## Roadmap

See the feature checklist above. Planned extras: SMS alerts, multi-doctor
queues, analytics, Hindi UI.

## License

MIT