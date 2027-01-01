# Hamrah — University Scholarship Search System

Production-ready scholarship search app built with **Next.js 16 App Router**, **Supabase**, and **PostgreSQL**.

---

## Tech Stack

- **Next.js 16.2** (App Router, Server Components, Server Actions)
- **Tailwind CSS v4**
- **Supabase** (Auth + PostgreSQL)
- **JavaScript** (no TypeScript)
- **No ORM** — raw Supabase JS client queries

---

## Project Structure

```
├── app/
│   ├── layout.js                 Root layout
│   ├── page.js                   → redirects to /dashboard
│   ├── login/
│   │   ├── layout.js
│   │   └── page.js               Login page
│   ├── dashboard/
│   │   ├── layout.js             Header + logout nav
│   │   └── page.js               Main dashboard (Server Component)
│   └── api/
│       ├── universities/[id]/    University detail endpoint
│       └── heartbeat/            GitHub Actions ping endpoint
├── components/
│   ├── ui/
│   │   ├── Spinner.js
│   │   └── Badge.js
│   ├── auth/
│   │   └── LoginForm.js          Login form (Client Component)
│   └── dashboard/
│       ├── FilterBar.js          Filter dropdowns + search
│       ├── ProgramsTable.js      Sortable data table
│       ├── Pagination.js         Page navigation
│       └── UniversityModal.js    University detail dialog
├── lib/
│   ├── supabase/
│   │   ├── client.js             Browser client
│   │   ├── server.js             Server client + admin client
│   │   └── middleware-client.js  Proxy/middleware client
│   ├── db/
│   │   ├── programs.js           Programs queries (filter/sort/paginate)
│   │   └── universities.js       University queries
│   └── auth/
│       └── actions.js            Login + logout Server Actions
├── scripts/
│   ├── run-migration.js          Database schema setup
│   ├── import-universities.js    Import universities-converted.json → DB
│   └── import-programs.js        Import programs-converted.json → DB
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── proxy.js                      Auth guard (Next.js 16 proxy)
└── .github/workflows/
    └── heartbeat.yml             Scheduled heartbeat
```

---

## First-Time Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env` to `.env.local` and add:

```env
NEXT_PUBLIC_SUPABASE_URL=https://edrvisrvdjmafwpjssok.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon_key>
SUPABASE_SERVICE_ROLE_KEY=<service_role_key>
HEARTBEAT_SECRET=hamrah-heartbeat-secret-2026

# For running migrations automatically (optional):
SUPABASE_DB_PASSWORD=<database_password>
# OR:
SUPABASE_DB_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
```

### 3. Run the database migration

**Option A — Automatic** (if you add `SUPABASE_DB_PASSWORD` to `.env.local`):

```bash
npm run db:migrate
```

**Option B — Print SQL and paste manually**:

```bash
node scripts/run-migration.js --print
```

Paste the output into: **Supabase Dashboard → SQL Editor → New Query → Run**

> This only needs to be done once.

### 4. Import data

```bash
# Import universities (~37 records)
npm run db:import-universities

# Import programs (~8000+ records, batched in 500s)
npm run db:import-programs

# Or both at once:
npm run db:import-all
```

### 5. Create a user

Users are created manually in **Supabase Dashboard → Authentication → Users → Add user**.

### 6. Start the dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

---

## Architecture Notes

### Authentication Flow

```
Request → proxy.js → getUser() → authenticated? → /dashboard
                                ↓ no
                               /login → loginAction() → /dashboard
```

- `proxy.js` runs on every request (Next.js 16 renamed `middleware.js` → `proxy.js`)
- Session cookies are managed by `@supabase/ssr`
- `getUser()` always verifies the JWT server-side (never trusts client-side state)

### Data Flow

```
URL params (filters, page, sort)
    ↓
dashboard/page.js (Server Component)
    ↓
lib/db/programs.js → Supabase PostgreSQL
    ↓
ProgramsTable + FilterBar (Client Components for interactivity)
```

All filtering, sorting, and pagination happens in PostgreSQL. The browser never receives the full dataset.

### JSON → Database

```
universities-converted.json / programs-converted.json
    ↓
scripts/import-*.js (Supabase JS client, service role key)
    ↓
programs / universities tables
    ↓
app reads via lib/db/*.js
```

---

## GitHub Actions

The heartbeat workflow pings `/api/heartbeat` every 15 minutes.

Set these secrets in **GitHub → Settings → Secrets**:
- `APP_URL` — your production URL (e.g. `https://hamrah.vercel.app`)
- `HEARTBEAT_SECRET` — same value as in `.env.local`

---

## npm Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run db:migrate` | Run database migration |
| `npm run db:import-universities` | Import universities-converted.json |
| `npm run db:import-programs` | Import programs-converted.json |
| `npm run db:import-all` | Import both files |
