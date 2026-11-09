# ZK MetaAds Engine v0.5.0: Setup with MySQL

## Prerequisites

- **Node.js 18 or later**: check with `node -v`
- **MySQL 8 or later** (MariaDB 10.5 or later also works), running as a service or from XAMPP

## Configure `.env`

```env
DB_CLIENT=mysql
MYSQL_URL=mysql://USER:PASSWORD@localhost:3306/rta_funnel
```

- Format: `mysql://user:password@host:3306/database`
- If your password contains special characters such as `@ : / # %`, URL-encode them. For example, `p@ss` becomes `p%40ss`.
- XAMPP's default `root` user has no password: `mysql://root@localhost:3306/rta_funnel`
- `POSTGRES_URL` can stay in the file. It is ignored while `DB_CLIENT=mysql`.

## Install & Launch (in PowerShell)

```powershell
# 1. Go to the project folder
cd "D:\ZK Software\Dev\Digital marketing\zk-metaads-engine-v0.4.0"

# 2. Create .env from the template (skip this if .env already exists)
Copy-Item .env.example .env

# 3. Edit .env:  DB_CLIENT=mysql, set MYSQL_URL with your user/password,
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
Schema applied to mysql from schema.mysql.sql
ZKMetaAds v0.5.0 Engine active on http://localhost:3000 (database: mysql)
AiSensy: SIMULATION (messages are logged, not sent) | Meta: SIMULATION
```

The AiSensy and Meta lines switch to `LIVE` once their real keys are in `.env`. Until then, nothing is sent, which is a safe way to test the whole funnel.

> **Upgrading from v0.4?** If `db:setup` says it found v0.4 tables, run `npm run db:reset` to recreate them. This deletes existing data.

`npm run db:setup` can be re-run safely. It only creates what is missing.

### Alternative: create the tables manually with the mysql CLI

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS rta_funnel CHARACTER SET utf8mb4;"
Get-Content schema.mysql.sql | mysql -u root -p rta_funnel
# or: npm run db:setup:mysql-cli
```

> PowerShell doesn't support `<` input redirection, so pipe the file with `Get-Content` as shown.
>
> If `mysql` isn't recognised, add `C:\Program Files\MySQL\MySQL Server 8.0\bin` to your PATH (XAMPP: `C:\xampp\mysql\bin`).

## Verify it's running

```powershell
# Health check: should show "database": "mysql"
Invoke-RestMethod http://localhost:3000/api/health

# Simulate an incoming WhatsApp message from a Freshers ad
# (creates a lead, registers it for the next Saturday webinar, queues confirmation + reminders)
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/webhooks/aisensy `
  -ContentType 'application/json' `
  -Body '{"phone":"919999900000","text":"Hi, I am interested in joining the HR Fresher Webinar. Please register me!"}'

# Check the data
mysql -u root -p rta_funnel -e "SELECT * FROM leads; SELECT workflow_code, campaign_name, scheduled_for, status FROM scheduled_messages;"
```

The landing page is at **http://localhost:3000** and the admin dashboard at **http://localhost:3000/admin.html** (enter your `ADMIN_TOKEN` in the top-right box).

Next steps (AiSensy templates, webhook, Meta ads, webinar-day routine) are in [WORKFLOWS.md](WORKFLOWS.md).

> Timestamps are stored in UTC. The engine sets the MySQL session time zone to `+00:00` automatically.

## Troubleshooting

| Error                                     | Fix                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `Access denied for user`                  | Wrong user or password in `MYSQL_URL`                               |
| `ECONNREFUSED 127.0.0.1:3306`             | MySQL isn't running. Start it in `services.msc` or the XAMPP panel. |
| `Table 'rta_funnel.leads' doesn't exist`  | Run `npm run db:setup`                                              |
| `Unknown database 'rta_funnel'`           | Run `npm run db:setup` (it creates the database)                    |
| `EADDRINUSE :3000`                        | Port in use. Change `PORT` in `.env`.                               |

To switch to PostgreSQL instead, see [README-POSTGRES.md](README-POSTGRES.md).
