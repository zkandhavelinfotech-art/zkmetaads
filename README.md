# ZK MetaAds Engine v0.5.0

RTA automates WhatsApp marketing through Meta and Instagram ads, lead qualification, webinar registration, reminders, community invitations, course enrollment, student onboarding, and learning follow-ups for freshers, recruiters, and senior job seekers.

Built with Node.js + Express. WhatsApp runs through AiSensy on **+91 77957 83535** (wa.aisensy.com/+917795783535).

The engine runs the full workflow end to end: 3 program streams (Freshers, Experienced TA, Senior 7+), stream-specific webinars, 5 timed reminders, post-webinar segmentation, enrollment and onboarding (WF-01 to WF-21). It works with **PostgreSQL** or **MySQL**.

## Guides

- **Setup with PostgreSQL:** [README-POSTGRES.md](README-POSTGRES.md)
- **Setup with MySQL:** [README-MYSQL.md](README-MYSQL.md)
- **Workflow & operations guide** (WF list, AiSensy templates, Meta ads, webinar-day steps): [WORKFLOWS.md](WORKFLOWS.md)

## Pages

| URL                                 | What it is                                                          |
| ----------------------------------- | ------------------------------------------------------------------- |
| `http://localhost:3000/`            | Landing page: 3 programs with next webinar dates and WhatsApp register buttons |
| `http://localhost:3000/admin.html`  | Admin dashboard: funnel reports, webinars & attendance, leads, handoffs, message queue, tools |

Set `ADMIN_TOKEN` in `.env` and enter it in the dashboard's token box. Without it, the admin pages are open to anyone who can reach the server.

## Choosing the database

```env
# Choose one: postgres | mysql
DB_CLIENT=postgres

POSTGRES_URL=postgresql://USER:PASSWORD@localhost:5432/rta_funnel
MYSQL_URL=mysql://USER:PASSWORD@localhost:3306/rta_funnel
```

To switch databases, change `DB_CLIENT`, run `npm run db:setup` once for the new database, and restart the server. The two databases are separate, so data is **not** copied from one to the other.

## Upgrading from v0.4

v0.5 uses a new schema. If you created tables with v0.4, `npm run db:setup` stops and tells you so. Run `npm run db:reset` to drop and recreate them. **This deletes existing lead data.**

## npm scripts

| Command                      | What it does                                                       |
| ---------------------------- | ------------------------------------------------------------------ |
| `npm start`                  | Start the server                                                   |
| `npm run dev`                | Start with nodemon (auto-restart on changes)                       |
| `npm run db:setup`           | Create the database and tables for the DB selected by `DB_CLIENT` (safe to re-run) |
| `npm run db:reset`           | Drop all tables and recreate them (**deletes data**)               |
| `npm run db:setup:psql`      | Apply `schema.postgres.sql` using the psql CLI                     |
| `npm run db:setup:mysql-cli` | Apply `schema.mysql.sql` using the mysql CLI                       |

## Project files

| File                  | Purpose                                                       |
| --------------------- | ------------------------------------------------------------- |
| `server.js`           | Routes (webhooks, public, admin, Meta) and scheduled jobs     |
| `config.js`           | Streams, schedules, reminder timings, AiSensy campaign names  |
| `lib/workflows.js`    | WF-01 to WF-21 logic: routing, registration, segmentation, enrollment |
| `lib/dispatcher.js`   | Sends queued WhatsApp messages with send-time checks and retries |
| `lib/aisensy.js`      | AiSensy API client (simulation mode without a key)            |
| `lib/meta.js`         | Meta CTWA campaign + ad set setup, ad to ad set lookup        |
| `lib/schedule.js`     | IST webinar schedule calculations                             |
| `lib/reports.js`      | Dashboard reporting queries                                   |
| `db.js`               | Database adapter: picks PostgreSQL or MySQL from `DB_CLIENT`  |
| `init-db.js`          | Creates the database and tables (`npm run db:setup` / `db:reset`) |
| `schema.postgres.sql` | PostgreSQL schema                                             |
| `schema.mysql.sql`    | MySQL schema                                                  |
| `public/`             | Landing page (`index.html`) and admin dashboard (`admin.html`) |

When writing new queries, use Postgres-style placeholders (`$1, $2, ...`) with `db.query(sql, params)`, and use `db.insert(sql, params)` when you need the new row's id. `db.js` converts them for MySQL automatically. Avoid database-specific SQL such as `RETURNING`, `INTERVAL '1 day'` or `ILIKE`. Compute dates in JavaScript and pass them in as parameters.
