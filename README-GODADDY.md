# ZKMetaAds Engine — GoDaddy Node.js & Dual-Database Deployment Guide

## 1. Deployment Modes (`zkads.in`)

### Phase 1 — Deploy Now Inside Folder `/zkemtads` on Your Existing Domain (`zkads.in`)
You can deploy this Node.js app under a subfolder like **`https://zkads.in/zkemtads`** (while keeping your main `zkads.in` website active and linking directly to it for Meta Ads demos/redirections):

1. In GoDaddy **cPanel -> File Manager**, upload the project files into folder `zkemtads` (e.g. `/home/<user>/zkemtads`).
2. In **cPanel -> Setup Node.js App**:
   - **Node.js version**: `20.x` or `22.x LTS`
   - **Application mode**: `Production`
   - **Application root**: `zkemtads`
   - **Application URL**: `zkads.in` -> `zkemtads` (`https://zkads.in/zkemtads`)
   - **Application startup file**: `app.js`
3. Set these **Environment Variables** in `.env` / cPanel Node.js UI:
   ```env
   APP_ENV=production
   NODE_ENV=production
   PORT=3000
    DB_CLIENT=mysql
    MYSQL_HOST=localhost
    MYSQL_PORT=3306
    MYSQL_USER=CPANEL_PREFIX_DBUSER
    MYSQL_PASSWORD=your_database_password
    MYSQL_DATABASE=CPANEL_PREFIX_DBNAME
   APP_BASE_PATH=/zkemtads
   MAIN_APP_DOMAIN=zkads.in
   ENGINE_APP_DOMAIN=zkads.in
   ENABLE_SUBDOMAIN_REDIRECTS=false
   COOKIE_DOMAIN=zkads.in
   ```
4. Key URLs on `zkads.in`:
   - **Main Webapp**: `https://zkads.in/zkemtads`
   - **Client Login**: `https://zkads.in/zkemtads/login`
   - **Client Admin (All Workspaces)**: `https://zkads.in/zkemtads/client/admin`
   - **Super Admin**: `https://zkads.in/zkemtads/superadmin`
   - **Meta Ads Redirection / Tracking Link**: `https://zkads.in/zkemtads/track/smeram?camp=smeram_camp_01&url=...`
   - **REST API v1 & Swagger UI**: `https://zkads.in/zkemtads/api/v1/docs`

### Dedicated Domain Deployment (Recommended)
Point the domains/subdomains in GoDaddy DNS / cPanel Domains to your Node.js app, clear `APP_BASE_PATH=`, and set `REDIRECT_SUBPATH_TO_MAIN_DOMAIN=true` only if you need to redirect traffic from a subfolder deployment to the root domain:

| Domain / Subdomain | Role | Routes |
| :--- | :--- | :--- |
| **`zkads.in`** | Main SaaS Marketing Webapp | `/` (Marketing), `/signup` (Client Signup), `/login` (Client Login), `/pricing` |
| **`adsapp.zkads.in`** | ZKMetaAds Marketing Engine App | `/client/admin` / `/admin` (Client Dashboard), `/superadmin` (Super Admin Dashboard), `/superadmin/login` (Super Admin Login) |
| **`adsapi.zkwaconnect.in`** | REST API v1 & Swagger Docs | `/api/v1/*` (Version 1 API), `/docs` / `/api/v1/docs` (Swagger UI), `/api/v1/openapi.json` (OpenAPI 3.0 Spec) |

---

## 2. Database Configuration (Dual Engine)

### Local Development — PostgreSQL 16
```env
DB_CLIENT=postgres
POSTGRES_URL=postgresql://postgres:postgres@localhost:5432/rta_funnel
```
Initialize locally:
```bash
npm run db:setup:postgres
```

### Live GoDaddy Hosting — MySQL / MariaDB
1. Create a MySQL database & user in **cPanel -> MySQL Databases** and grant **All Privileges**.
2. Configure `.env` (or cPanel Node.js App Environment Variables). Use the MySQL host shown by your hosting provider. `localhost` is typical when the Node.js app and MySQL run on the same cPanel account; it is wrong when the app runs in a separate container or hosting service. In that case, use the provider's remote database hostname and allow that app host in the database remote-access settings:
   ```env
   APP_ENV=production
   NODE_ENV=production
   PORT=3000
    DB_CLIENT=mysql
    MYSQL_HOST=localhost
    MYSQL_PORT=3306
    MYSQL_USER=CPANEL_PREFIX_DBUSER
    MYSQL_PASSWORD=your_database_password
    MYSQL_DATABASE=CPANEL_PREFIX_DBNAME
   MAIN_APP_DOMAIN=zkads.in
   ENGINE_APP_DOMAIN=adsapp.zkads.in
   API_DOMAIN=adsapi.zkwaconnect.in
   COOKIE_DOMAIN=.zkads.in
   ENABLE_SUBDOMAIN_REDIRECTS=true
   ```
   `MYSQL_URL=mysql://USER:PASSWORD@HOST:3306/DATABASE` is also supported. URL-encode special characters in the username or password when using this form. Do not add placeholder credentials to production.
3. Import `schema.mysql.sql` via **phpMyAdmin** or run:
   ```bash
   npm run db:setup:mysql
   ```

---

## 3. GoDaddy cPanel Node.js Application Setup

1. Open **Setup Node.js App** in cPanel.
2. **Node.js version**: `20.x` or `22.x LTS` (also compatible with Node 24).
3. **Application mode**: `Production`.
4. **Application startup file**: `app.js` (delegates directly to `server.js`) or `server.js`.
5. Click **Run NPM Install**, verify `.env` variables, then **Restart**.
6. Verify Swagger UI at `https://adsapi.zkwaconnect.in/docs` (or `/api/v1/docs`).
