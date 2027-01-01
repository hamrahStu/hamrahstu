<p align="center">
  <img src="public/brand/logo-vertical-color.png" alt="HD Education — همراه دانشجو" width="240" />
</p>

<h3 align="center">University Programs and Scholarship System</h3>

The internal platform of **HD Education (همراه دانشجو)** for finding and comparing university programs, tuition fees and admission requirements, and sharing them with students.

> **Private product.** Access is limited to authorised HD Education staff.

## Features

- **Program search:** filter, sort and page through thousands of programs.
- **University profiles:** important dates, exams, required documents, deposits, discounts and preparatory-year information.
- **Exports:** branded PDF and Excel files, with the staff member's contact details on the PDF.
- **Staff sign-in:** the application pages require an account.

## Technology

| Area | Choice |
|------|--------|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Interface | React 19, Tailwind CSS 4 |
| Database and sign-in | Supabase (PostgreSQL, Auth) |
| Exports | jsPDF, SheetJS |

## Architecture

```
Browser ──► proxy.js (session check) ──► Server Components ──► Supabase
```

| Path | Contents |
|------|----------|
| `app/` | Pages and API routes |
| `components/` | Interface components |
| `lib/` | Database queries, authentication, exports |
| `scripts/` | Database setup and data import |
| `supabase/migrations/` | Database schema |
| `public/brand/` | Logo files |

Filtering, sorting and pagination run in the database, so the program list is loaded one page at a time.

## Development

Requires Node.js 20.9 or later and a Supabase project.

```bash
npm install
cp .env.example .env.local   # then fill in your own values
npm run db:migrate           # first-time database setup
npm run dev                  # http://localhost:3000
```

Staff accounts are created by an administrator in the Supabase dashboard.

## Data updates

Program and university data is supplied as two JSON files in the project root, `universities-converted.json` and `programs-converted.json`. These files are confidential and excluded from version control.

```bash
npm run db:import-all
```

> **Warning:** an import replaces all existing rows. Back up the database first.

## Security

- Never commit environment files, keys, passwords or data files.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses database access rules. Use it only on the server and in local scripts.
- Use a long, randomly generated `HEARTBEAT_SECRET`, and replace any secret that has been exposed.
- Enable row-level security on database tables and disable public sign-up.
- Report security concerns privately to the system administrator, not in public issues.

## Deployment

The application is built with `npm run build` and needs the variables listed in `.env.example` set in the hosting environment. A scheduled GitHub Actions workflow calls `/api/heartbeat` every three days to keep the database active. It requires the `HEARTBEAT_SECRET` repository secret.

---

© HD Education (همراه دانشجو). All rights reserved. Proprietary software: no licence is granted to copy, modify or distribute it.
