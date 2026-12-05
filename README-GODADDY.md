# ZKMetaAds Engine — GoDaddy Node.js & Dual-Database Deployment Guide

## 1. Deployment Modes (Launch Now on `zkgrowth360.in/zkemtads` or Full `zkmetaads.in`)

### Phase 1 — Deploy Now Inside Folder `/zkemtads` on Your Existing Domain (`zkgrowth360.in`)
You can deploy this Node.js app under a subfolder like **`https://zkgrowth360.in/zkemtads`** (while keeping your main `zkgrowth360.in` website active and linking directly to it for Meta Ads demos/redirections):

1. In GoDaddy **cPanel -> File Manager**, upload the project files into folder `zkemtads` (e.g. `/home/<user>/zkemtads`).
2. In **cPanel -> Setup Node.js App**:
   - **Node.js version**: `20.x` or `22.x LTS`
   - **Application mode**: `Production`
   - **Application root**: `zkemtads`
   - **Application URL**: `zkgrowth360.in` -> `zkemtads` (`https://zkgrowth360.in/zkemtads`)
   - **Application startup file**: `app.js`
3. Set these **Environment Variables** in `.env` / cPanel Node.js UI:
   ```env
   APP_ENV=production
   NODE_ENV=production
   PORT=3000
   DB_CLIENT=mysql
   MYSQL_URL=mysql://DB_USER:DB_PASS@127.0.0.1:3306/DB_NAME
   APP_BASE_PATH=/zkemtads
   MAIN_APP_DOMAIN=zkgrowth360.in
   ENGINE_APP_DOMAIN=zkgrowth360.in
   ENABLE_SUBDOMAIN_REDIRECTS=false
   COOKIE_DOMAIN=zkgrowth360.in
   ```
4. Key URLs on `zkgrowth360.in`:
   - **Main Webapp**: `https://zkgrowth360.in/zkemtads`
   - **Client Login**: `https://zkgrowth360.in/zkemtads/login`
   - **Client Admin (All Workspaces)**: `https://zkgrowth360.in/zkemtads/client/admin`
   - **Super Admin**: `https://zkgrowth360.in/zkemtads/superadmin`
   - **Meta Ads Redirection / Tracking Link**: `https://zkgrowth360.in/zkemtads/track/smeram?camp=smeram_camp_01&url=...`
   - **REST API v1 & Swagger UI**: `https://zkgrowth360.in/zkemtads/api/v1/docs`

### Phase 2 — Upgrade Later When You Purchase `zkmetaads.in`
Once you purchase `zkmetaads.in`, point all three domains/subdomains in GoDaddy DNS / cPanel Domains to your Node.js app, clear `APP_BASE_PATH=`, and (optionally) set `REDIRECT_SUBPATH_TO_MAIN_DOMAIN=true` to forward old `zkgrowth360.in/zkemtads` visitors directly to `https://zkmetaads.in`:

| Domain / Subdomain | Role | Routes |
| :--- | :--- | :--- |
| **`zkmetaads.in`** | Main SaaS Marketing Webapp | `/` (Marketing), `/signup` (Client Signup), `/login` (Client Login), `/pricing` |
| **`adsapp.zkmetaads.in`** | ZKMetaAds Marketing Engine App | `/client/admin` / `/admin` (Client Dashboard), `/superadmin` (Super Admin Dashboard), `/superadmin/login` (Super Admin Login) |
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
2. Configure `.env` (or cPanel Node.js App Environment Variables):
   ```env
   APP_ENV=production
   NODE_ENV=production
   PORT=3000
   DB_CLIENT=mysql
   MYSQL_URL=mysql://DB_USER:DB_PASS@127.0.0.1:3306/DB_NAME
   MAIN_APP_DOMAIN=zkmetaads.in
   ENGINE_APP_DOMAIN=adsapp.zkmetaads.in
   API_DOMAIN=adsapi.zkwaconnect.in
   COOKIE_DOMAIN=.zkmetaads.in
   ENABLE_SUBDOMAIN_REDIRECTS=true
   ```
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
