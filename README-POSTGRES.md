# ZK MetaAds Engine v0.5.0: Setup with PostgreSQL

## Prerequisites

- **Node.js 18 or later**: check with `node -v`
- **PostgreSQL 13 or later**, with its service running (check in `services.msc`; look for `postgresql-x64-<version>`)

## Configure `.env`

```env
DB_CLIENT=postgres
POSTGRES_URL=postgresql://USER:PASSWORD@localhost:5432/rta_funnel
```

- Format: `postgresql://user:password@host:5432/database`
- If your password contains special characters such as `@ : / # %`, URL-encode them. For example, `p@ss` becomes `p%40ss`.
- `DATABASE_URL` from older versions still works as a fallback.
- `MYSQL_URL` can stay in the file. It is ignored while `DB_CLIENT=postgres`.

## Install & Launch (in PowerShell)

```powershell
# 1. Go to the project folder
cd "D:\ZK Software\Dev\Digital marketing\zk-metaads-engine-v0.4.0"

# 2. Create .env from the template (skip this if .env already exists)
Copy-Item .env.example .env

# 3. Edit .env:  DB_CLIENT=postgres, set POSTGRES_URL with your user/password,
#    and set ADMIN_TOKEN to a long random value (protects the admin dashboard)
notepad .env

# 4. Install dependencies
npm install

# 5. Create the database and tables (the database is created automatically if missing)
npm run db:setup

# 6. Start the engine
npm start          # or: npm run dev   (auto-restart with nodemon)
```

Expected output:

```
Created PostgreSQL database "rta_funnel"
Schema applied to postgres from schema.postgres.sql
ZKMetaAds v0.5.0 Engine active on http://localhost:3000 (database: postgres)
AiSensy: SIMULATION (messages are logged, not sent) | Meta: SIMULATION
```

The AiSensy and Meta lines switch to `LIVE` once their real keys are in `.env`. Until then, nothing is sent, which is a safe way to test the whole funnel.

> **Upgrading from v0.4?** If `db:setup` says it found v0.4 tables, run `npm run db:reset` to recreate them. This deletes existing data.

`npm run db:setup` can be re-run safely. It only creates what is missing.

### Alternative: create the tables manually with psql

```powershell
psql -U postgres -c "CREATE DATABASE rta_funnel;"
psql -U postgres -d rta_funnel -f schema.postgres.sql
# or: npm run db:setup:psql
```

> If `psql` isn't recognised, add `C:\Program Files\PostgreSQL\<version>\bin` to your PATH.

## Verify it's running

```powershell
# Health check: should show "database": "postgres"
Invoke-RestMethod http://localhost:3000/api/health

# Simulate an incoming WhatsApp message from a Freshers ad
# (creates a lead, registers it for the next Saturday webinar, queues confirmation + reminders)
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/webhooks/aisensy `
  -ContentType 'application/json' `
  -Body '{"phone":"919999900000","text":"Hi, I am interested in joining the HR Fresher Webinar. Please register me!"}'

# Check the data
psql -U postgres -d rta_funnel -c "SELECT * FROM leads;"
psql -U postgres -d rta_funnel -c "SELECT workflow_code, campaign_name, scheduled_for, status FROM scheduled_messages;"
```

The landing page is at **http://localhost:3000** and the admin dashboard at **http://localhost:3000/admin.html** (enter your `ADMIN_TOKEN` in the top-right box).

Next steps (AiSensy templates, webhook, Meta ads, webinar-day routine) are in [WORKFLOWS.md](WORKFLOWS.md).

## Troubleshooting

| Error                                    | Fix                                                                  |
| ---------------------------------------- | -------------------------------------------------------------------- |
| `password authentication failed`         | Wrong user or password in `POSTGRES_URL`                             |
| `ECONNREFUSED 127.0.0.1:5432`            | PostgreSQL service isn't running. Start it in `services.msc`.        |
| `relation "leads" does not exist`        | Run `npm run db:setup`                                               |
| `permission denied to create database`   | Use a superuser, or create `rta_funnel` manually and grant access    |
| `EADDRINUSE :3000`                       | Port in use. Change `PORT` in `.env`.                                |

To switch to MySQL instead, see [README-MYSQL.md](README-MYSQL.md).
