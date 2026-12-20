// Universal Database Migration & Patch Engine (v0.6.0)
// Works seamlessly for both MySQL / MariaDB and PostgreSQL
// Safe, non-destructive, and 100% idempotent.
// Usage: node migrations/migrate.js [--client=mysql|postgres]
require('dotenv').config();

const clientArg = process.argv.find((a) => a.startsWith('--client='));
let targetClient = clientArg
  ? clientArg.split('=')[1].toLowerCase()
  : process.argv.includes('--mysql')
  ? 'mysql'
  : process.argv.includes('--postgres') || process.argv.includes('--pg')
  ? 'postgres'
  : (process.env.DB_CLIENT || 'postgres').toLowerCase();

if (targetClient === 'pg') targetClient = 'postgres';
process.env.DB_CLIENT = targetClient;

const db = require('../db');

// Helper to check if a table exists
async function tableExists(tableName) {
  if (db.client === 'mysql') {
    const res = await db.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = $1`,
      [tableName]
    );
    return res.rows && res.rows.length > 0;
  } else {
    const res = await db.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = $1`,
      [tableName]
    );
    return res.rows && res.rows.length > 0;
  }
}

// Helper to check if a column exists
async function columnExists(tableName, columnName) {
  if (db.client === 'mysql') {
    const res = await db.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = $1 AND COLUMN_NAME = $2`,
      [tableName, columnName]
    );
    return res.rows && res.rows.length > 0;
  } else {
    const res = await db.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1 AND column_name = $2`,
      [tableName, columnName]
    );
    return res.rows && res.rows.length > 0;
  }
}

// Helper to check if an index exists
async function indexExists(tableName, indexName) {
  if (db.client === 'mysql') {
    const res = await db.query(
      `SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = $1 AND INDEX_NAME = $2`,
      [tableName, indexName]
    );
    return res.rows && res.rows.length > 0;
  } else {
    const res = await db.query(
      `SELECT indexname FROM pg_indexes WHERE schemaname = current_schema() AND tablename = $1 AND indexname = $2`,
      [tableName, indexName]
    );
    return res.rows && res.rows.length > 0;
  }
}

// Safe column addition
async function ensureColumn(tableName, columnName, definition) {
  const exists = await columnExists(tableName, columnName);
  if (!exists) {
    console.log(`  [PATCH] Adding column ${tableName}.${columnName}...`);
    await db.query(`ALTER TABLE ${db.client === 'mysql' ? '`' + tableName + '`' : '"' + tableName + '"'} ADD COLUMN ${columnName} ${definition}`);
    return true;
  }
  return false;
}

// Safe index creation
async function ensureIndex(tableName, indexName, columnsSql) {
  const exists = await indexExists(tableName, indexName);
  if (!exists) {
    console.log(`  [PATCH] Creating index ${indexName} on ${tableName}...`);
    await db.query(`CREATE INDEX ${indexName} ON ${db.client === 'mysql' ? '`' + tableName + '`' : '"' + tableName + '"'} (${columnsSql})`);
    return true;
  }
  return false;
}

async function runMigration() {
  console.log(`=======================================================`);
  console.log(`ZK MetaAds Engine - Database Migration / Patch Engine`);
  console.log(`Target Database: ${db.client.toUpperCase()}`);
  console.log(`=======================================================`);

  const isMySql = db.client === 'mysql';

  // 1. Ensure tenants table exists
  console.log(`Checking table: tenants...`);
  if (!(await tableExists('tenants'))) {
    console.log(`  [CREATE] Creating tenants table...`);
    if (isMySql) {
      await db.query(`
        CREATE TABLE tenants (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          code VARCHAR(50) UNIQUE NOT NULL,
          agency_id VARCHAR(50) NULL,
          industry VARCHAR(60) DEFAULT 'D2C_ECOMMERCE',
          contact_person VARCHAR(100),
          email VARCHAR(150),
          phone VARCHAR(20),
          plan VARCHAR(50) DEFAULT 'Growth Pro',
          status VARCHAR(30) DEFAULT 'ACTIVE',
          monthly_budget DECIMAL(12, 2) DEFAULT 15000.00,
          whatsapp_provider VARCHAR(30) DEFAULT 'aisensy',
          aisensy_status VARCHAR(50) DEFAULT 'CONNECTED_LIVE',
          aisensy_api_key TEXT,
          aisensy_project_id VARCHAR(100),
          aisensy_project_api_key VARCHAR(100),
          zkwa_status VARCHAR(50) DEFAULT 'READY_TO_CONNECT',
          zkwa_api_url VARCHAR(255) DEFAULT 'http://localhost:3002',
          zkwa_api_key TEXT,
          zkwa_waba_id VARCHAR(100),
          zkwa_phone_number_id VARCHAR(100),
          meta_status VARCHAR(50) DEFAULT 'READY_TO_CONNECT',
          meta_access_token TEXT,
          meta_ad_account_id VARCHAR(100),
          meta_page_id VARCHAR(100),
          whatsapp_number VARCHAR(20),
          zoom_secret_token VARCHAR(255),
          zoom_meeting_url VARCHAR(500),
          upi_id VARCHAR(100),
          upi_payee_name VARCHAR(150),
          razorpay_secret VARCHAR(255),
          auto_segment_webinar BOOLEAN DEFAULT TRUE,
          created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
          updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    } else {
      await db.query(`
        CREATE TABLE tenants (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          code VARCHAR(50) UNIQUE NOT NULL,
          agency_id VARCHAR(50) NULL,
          industry VARCHAR(60) DEFAULT 'D2C_ECOMMERCE',
          contact_person VARCHAR(100),
          email VARCHAR(150),
          phone VARCHAR(20),
          plan VARCHAR(50) DEFAULT 'Growth Pro',
          status VARCHAR(30) DEFAULT 'ACTIVE',
          monthly_budget NUMERIC(12, 2) DEFAULT 15000.00,
          whatsapp_provider VARCHAR(30) DEFAULT 'aisensy',
          aisensy_status VARCHAR(50) DEFAULT 'CONNECTED_LIVE',
          aisensy_api_key TEXT,
          aisensy_project_id VARCHAR(100),
          aisensy_project_api_key VARCHAR(100),
          zkwa_status VARCHAR(50) DEFAULT 'READY_TO_CONNECT',
          zkwa_api_url VARCHAR(255) DEFAULT 'http://localhost:3002',
          zkwa_api_key TEXT,
          zkwa_waba_id VARCHAR(100),
          zkwa_phone_number_id VARCHAR(100),
          meta_status VARCHAR(50) DEFAULT 'READY_TO_CONNECT',
          meta_access_token TEXT,
          meta_ad_account_id VARCHAR(100),
          meta_page_id VARCHAR(100),
          whatsapp_number VARCHAR(20),
          zoom_secret_token VARCHAR(255),
          zoom_meeting_url VARCHAR(500),
          upi_id VARCHAR(100),
          upi_payee_name VARCHAR(150),
          razorpay_secret VARCHAR(255),
          auto_segment_webinar BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    }
  } else {
    // Check and add any missing columns in tenants
    await ensureColumn('tenants', 'agency_id', `VARCHAR(50) NULL`);
    await ensureColumn('tenants', 'industry', `VARCHAR(60) DEFAULT 'D2C_ECOMMERCE'`);
    await ensureColumn('tenants', 'whatsapp_provider', `VARCHAR(30) DEFAULT 'aisensy'`);
    await ensureColumn('tenants', 'zkwa_status', `VARCHAR(50) DEFAULT 'READY_TO_CONNECT'`);
    await ensureColumn('tenants', 'zkwa_api_url', `VARCHAR(255) DEFAULT 'http://localhost:3000'`);
    await ensureColumn('tenants', 'zkwa_api_key', `TEXT`);
    await ensureColumn('tenants', 'zkwa_waba_id', `VARCHAR(100)`);
    await ensureColumn('tenants', 'zkwa_phone_number_id', `VARCHAR(100)`);
    await ensureColumn('tenants', 'aisensy_status', `VARCHAR(50) DEFAULT 'CONNECTED_LIVE'`);
    await ensureColumn('tenants', 'aisensy_api_key', `TEXT`);
    await ensureColumn('tenants', 'aisensy_project_id', `VARCHAR(100)`);
    await ensureColumn('tenants', 'aisensy_project_api_key', `VARCHAR(100)`);
    await ensureColumn('tenants', 'aisensy_waba_id', `VARCHAR(100)`);
    await ensureColumn('tenants', 'aisensy_phone_number_id', `VARCHAR(100)`);
    await ensureColumn('tenants', 'monthly_budget', isMySql ? `DECIMAL(12, 2) DEFAULT 15000.00` : `NUMERIC(12, 2) DEFAULT 15000.00`);
    await ensureColumn('tenants', 'auto_segment_webinar', `BOOLEAN DEFAULT TRUE`);
    await ensureColumn('tenants', 'custom_domain', `VARCHAR(255)`);
    await ensureColumn('tenants', 'cname_verified', `BOOLEAN DEFAULT FALSE`);
    await ensureColumn('tenants', 'brand_logo_url', `VARCHAR(500)`);
    await ensureColumn('tenants', 'brand_primary_color', `VARCHAR(20) DEFAULT '#059669'`);
    await ensureColumn('tenants', 'brand_company_name', `VARCHAR(150)`);
    await ensureColumn('tenants', 'brand_tagline', `VARCHAR(255)`);
    await ensureColumn('tenants', 'client_type', `VARCHAR(50) DEFAULT 'META_ADS_WHATSAPP'`);
    await ensureColumn('tenants', 'facebook_page', `VARCHAR(255)`);
    await ensureColumn('tenants', 'facebook_page_id', `VARCHAR(100)`);
    await ensureColumn('tenants', 'instagram_handle', `VARCHAR(100)`);
    await ensureColumn('tenants', 'instagram_actor_id', `VARCHAR(100)`);
  }

  // 2. Ensure admin_users table exists
  console.log(`Checking table: admin_users...`);
  if (!(await tableExists('admin_users'))) {
    console.log(`  [CREATE] Creating admin_users table...`);
    if (isMySql) {
      await db.query(`
        CREATE TABLE admin_users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          tenant_id VARCHAR(50) NULL,
          email VARCHAR(150) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          full_name VARCHAR(100) NOT NULL,
          role VARCHAR(30) NOT NULL DEFAULT 'CLIENT_ADMIN',
          status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
          mfa_secret VARCHAR(512) NULL, mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE, mfa_enrolled_at DATETIME(3) NULL, mfa_last_counter BIGINT NULL,
          last_login_at DATETIME(3) NULL,
          created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
          updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
          FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    } else {
      await db.query(`
        CREATE TABLE admin_users (
          id SERIAL PRIMARY KEY,
          tenant_id VARCHAR(50) NULL REFERENCES tenants(id) ON DELETE CASCADE,
          email VARCHAR(150) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          full_name VARCHAR(100) NOT NULL,
          role VARCHAR(30) NOT NULL DEFAULT 'CLIENT_ADMIN',
          status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
          mfa_secret VARCHAR(512) NULL, mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE, mfa_enrolled_at TIMESTAMPTZ NULL, mfa_last_counter BIGINT NULL,
          last_login_at TIMESTAMPTZ NULL,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    }
  } else {
    await ensureColumn('admin_users', 'tenant_id', `VARCHAR(50) NULL`);
    await ensureColumn('admin_users', 'role', `VARCHAR(30) NOT NULL DEFAULT 'CLIENT_ADMIN'`);
    await ensureColumn('admin_users', 'status', `VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'`);
    await ensureColumn('admin_users', 'mfa_secret', `VARCHAR(512) NULL`);
    await ensureColumn('admin_users', 'mfa_enabled', `BOOLEAN NOT NULL DEFAULT FALSE`);
    await ensureColumn('admin_users', 'mfa_enrolled_at', db.client === 'mysql' ? `DATETIME(3) NULL` : `TIMESTAMPTZ NULL`);
    await ensureColumn('admin_users', 'mfa_last_counter', `BIGINT NULL`);
  }

  // 3. Ensure leads table columns
  console.log(`Checking table: leads...`);
  if (await tableExists('leads')) {
    await ensureColumn('leads', 'tenant_id', `VARCHAR(50) NOT NULL DEFAULT 'rta'`);
    await ensureColumn('leads', 'lms_user_id', `VARCHAR(100) NULL`);
    await ensureColumn('leads', 'lms_course_progress', `INT DEFAULT 0`);
    await ensureColumn('leads', 'lms_last_activity_at', isMySql ? `DATETIME(3) NULL` : `TIMESTAMPTZ NULL`);
    await ensureColumn('leads', 'lms_completed_at', isMySql ? `DATETIME(3) NULL` : `TIMESTAMPTZ NULL`);
    await ensureColumn('leads', 'source_campaign', `VARCHAR(150) NULL`);
    await ensureColumn('leads', 'source_adset', `VARCHAR(150) NULL`);
    await ensureColumn('leads', 'source_ad_id', `VARCHAR(50) NULL`);
    await ensureColumn('leads', 'source_url', `VARCHAR(500) NULL`);
    await ensureColumn('leads', 'ctwa_clid', `VARCHAR(255) NULL`);
    await ensureColumn('leads', 'opted_out', `BOOLEAN NOT NULL DEFAULT FALSE`);
    await ensureColumn('leads', 'needs_human', `BOOLEAN NOT NULL DEFAULT FALSE`);
    await ensureColumn('leads', 'last_inbound_at', isMySql ? `DATETIME(3) NULL` : `TIMESTAMPTZ NULL`);
    await ensureIndex('leads', 'idx_leads_tenant_status', 'tenant_id, stream, status');
  }

  // 4. Ensure other core tables have tenant_id
  const scopedTables = [
    'webinar_sessions',
    'webinar_registrations',
    'scheduled_messages',
    'inbound_messages',
    'enrollments',
    'lead_events',
  ];

  for (const table of scopedTables) {
    if (await tableExists(table)) {
      console.log(`Checking table: ${table}...`);
      await ensureColumn(table, 'tenant_id', `VARCHAR(50) NOT NULL DEFAULT 'rta'`);
    }
  }

  if (await tableExists('webinar_sessions')) {
    await ensureColumn('webinar_sessions', 'segmented_at', isMySql ? `DATETIME(3) NULL` : `TIMESTAMPTZ NULL`);
    await ensureIndex('webinar_sessions', 'idx_sessions_upcoming', 'tenant_id, stream, status, scheduled_at');
  }

  if (await tableExists('scheduled_messages')) {
    await ensureIndex('scheduled_messages', 'idx_messages_due', 'status, scheduled_for');
    await ensureIndex('scheduled_messages', 'idx_messages_tenant', 'tenant_id');
  }

  // 5. Ensure lms_progress_events table exists
  console.log(`Checking table: lms_progress_events...`);
  if (!(await tableExists('lms_progress_events'))) {
    console.log(`  [CREATE] Creating lms_progress_events table...`);
    if (isMySql) {
      await db.query(`
        CREATE TABLE lms_progress_events (
          id INT AUTO_INCREMENT PRIMARY KEY,
          tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta',
          lead_id INT NOT NULL,
          event_type VARCHAR(50) NOT NULL,
          module_name VARCHAR(150),
          progress_percent INT DEFAULT 0,
          details TEXT,
          created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
          INDEX idx_lms_lead (lead_id),
          INDEX idx_lms_tenant (tenant_id),
          FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
          FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    } else {
      await db.query(`
        CREATE TABLE lms_progress_events (
          id SERIAL PRIMARY KEY,
          tenant_id VARCHAR(50) NOT NULL DEFAULT 'rta' REFERENCES tenants(id) ON DELETE CASCADE,
          lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
          event_type VARCHAR(50) NOT NULL,
          module_name VARCHAR(150),
          progress_percent INT DEFAULT 0,
          details TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_lms_lead ON lms_progress_events (lead_id);
        CREATE INDEX IF NOT EXISTS idx_lms_tenant ON lms_progress_events (tenant_id);
      `);
    }
  }

  // 6. Ensure app_settings table exists
  console.log(`Checking table: app_settings...`);
  if (!(await tableExists('app_settings'))) {
    console.log(`  [CREATE] Creating app_settings table...`);
    if (isMySql) {
      await db.query(`
        CREATE TABLE app_settings (
          setting_key VARCHAR(100) PRIMARY KEY,
          setting_value TEXT NOT NULL,
          updated_at DATETIME(3) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    } else {
      await db.query(`
        CREATE TABLE app_settings (
          setting_key VARCHAR(100) PRIMARY KEY,
          setting_value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NULL
        );
      `);
    }
  }

  // 6B. Production Meta sync, job and audit records. These tables make Meta the
  // remote source of truth and make every external side effect traceable.
  console.log(`Checking production Meta sync tables...`);
  if (!(await tableExists('meta_remote_objects'))) {
    await db.query(isMySql ? `
      CREATE TABLE meta_remote_objects (
        id VARCHAR(180) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, object_type VARCHAR(40) NOT NULL,
        meta_id VARCHAR(100) NOT NULL, parent_meta_id VARCHAR(100) NULL, local_id VARCHAR(100) NULL,
        sync_status VARCHAR(30) NOT NULL, payload_json LONGTEXT NOT NULL, last_synced_at DATETIME(3) NULL,
        created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        UNIQUE KEY uq_meta_remote_object (tenant_id, object_type, meta_id),
        INDEX idx_meta_remote_tenant_status (tenant_id, sync_status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;` : `
      CREATE TABLE meta_remote_objects (
        id VARCHAR(180) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        object_type VARCHAR(40) NOT NULL, meta_id VARCHAR(100) NOT NULL, parent_meta_id VARCHAR(100), local_id VARCHAR(100),
        sync_status VARCHAR(30) NOT NULL, payload_json TEXT NOT NULL, last_synced_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (tenant_id, object_type, meta_id)
      ); CREATE INDEX idx_meta_remote_tenant_status ON meta_remote_objects (tenant_id, sync_status);`);
  }
  if (!(await tableExists('meta_sync_jobs'))) {
    await db.query(isMySql ? `
      CREATE TABLE meta_sync_jobs (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, operation VARCHAR(80) NOT NULL,
        idempotency_key VARCHAR(128) NOT NULL, status VARCHAR(30) NOT NULL, payload_json LONGTEXT NOT NULL,
        attempts INT NOT NULL DEFAULT 0, available_at DATETIME(3) NULL, error_json LONGTEXT NULL,
        created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        UNIQUE KEY uq_meta_sync_idempotency (tenant_id, idempotency_key), INDEX idx_meta_sync_queue (status, available_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;` : `
      CREATE TABLE meta_sync_jobs (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        operation VARCHAR(80) NOT NULL, idempotency_key VARCHAR(128) NOT NULL, status VARCHAR(30) NOT NULL,
        payload_json TEXT NOT NULL, attempts INT NOT NULL DEFAULT 0, available_at TIMESTAMPTZ, error_json TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (tenant_id, idempotency_key)
      ); CREATE INDEX idx_meta_sync_queue ON meta_sync_jobs (status, available_at);`);
  }
  if (!(await tableExists('meta_audit_events'))) {
    await db.query(isMySql ? `
      CREATE TABLE meta_audit_events (
        id BIGINT AUTO_INCREMENT PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, actor_id VARCHAR(100) NULL,
        action VARCHAR(100) NOT NULL, entity_type VARCHAR(40) NOT NULL, entity_id VARCHAR(100) NULL,
        before_json LONGTEXT NULL, after_json LONGTEXT NULL, request_id VARCHAR(100) NULL,
        created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_meta_audit_tenant_time (tenant_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;` : `
      CREATE TABLE meta_audit_events (
        id BIGSERIAL PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        actor_id VARCHAR(100), action VARCHAR(100) NOT NULL, entity_type VARCHAR(40) NOT NULL, entity_id VARCHAR(100),
        before_json TEXT, after_json TEXT, request_id VARCHAR(100), created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      ); CREATE INDEX idx_meta_audit_tenant_time ON meta_audit_events (tenant_id, created_at);`);
  }
  if (!(await tableExists('suite_event_ledger'))) {
    await db.query(isMySql ? `
      CREATE TABLE suite_event_ledger (
        id VARCHAR(100) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, event_type VARCHAR(80) NOT NULL,
        meta_campaign_id VARCHAR(100), meta_adset_id VARCHAR(100), meta_ad_id VARCHAR(100), waba_id VARCHAR(100),
        phone_number_id VARCHAR(100), contact_id VARCHAR(100), payload_json LONGTEXT NOT NULL,
        received_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_suite_event_tenant_time (tenant_id, received_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;` : `
      CREATE TABLE suite_event_ledger (
        id VARCHAR(100) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        event_type VARCHAR(80) NOT NULL, meta_campaign_id VARCHAR(100), meta_adset_id VARCHAR(100), meta_ad_id VARCHAR(100),
        waba_id VARCHAR(100), phone_number_id VARCHAR(100), contact_id VARCHAR(100), payload_json TEXT NOT NULL,
        received_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      ); CREATE INDEX idx_suite_event_tenant_time ON suite_event_ledger (tenant_id, received_at);`);
  }

  // 6C. Tenant-bound Meta Ads domain ledger. app_settings and UI state are not
  // suitable for advertising records: they cannot enforce ownership, preserve
  // immutable Meta IDs, or provide a reliable reconciliation/audit history.
  console.log(`Checking tenant Meta Ads domain tables...`);
  const metaDomainTables = isMySql ? [
    `CREATE TABLE IF NOT EXISTS meta_ad_connections (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, business_id VARCHAR(100), page_id VARCHAR(100),
      instagram_actor_id VARCHAR(100), waba_id VARCHAR(100), token_health VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN',
      token_expires_at DATETIME(3), last_checked_at DATETIME(3), last_error TEXT, created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), UNIQUE KEY uq_meta_connection_tenant (tenant_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_ad_accounts (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, connection_id VARCHAR(64), meta_ad_account_id VARCHAR(100) NOT NULL,
      name VARCHAR(255), currency VARCHAR(10), account_status VARCHAR(40), spend_cap DECIMAL(18,2), funding_health VARCHAR(30) DEFAULT 'UNKNOWN',
      last_synced_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_meta_ad_account (tenant_id, meta_ad_account_id), INDEX idx_meta_ad_accounts_tenant (tenant_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_campaigns (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, ad_account_id VARCHAR(100) NOT NULL, meta_campaign_id VARCHAR(100) NOT NULL,
      name VARCHAR(255) NOT NULL, objective VARCHAR(80), configured_status VARCHAR(30), effective_status VARCHAR(30), lifecycle_status VARCHAR(30) NOT NULL DEFAULT 'SYNCED',
      version_no INT NOT NULL DEFAULT 1, idempotency_key VARCHAR(128), payload_json LONGTEXT NOT NULL, last_synced_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_meta_campaign (tenant_id, meta_campaign_id), UNIQUE KEY uq_meta_campaign_idempotency (tenant_id, idempotency_key), INDEX idx_meta_campaigns_tenant_status (tenant_id, lifecycle_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_ad_sets (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, meta_campaign_id VARCHAR(100) NOT NULL, meta_adset_id VARCHAR(100) NOT NULL,
      name VARCHAR(255), configured_status VARCHAR(30), effective_status VARCHAR(30), daily_budget_minor BIGINT, targeting_json LONGTEXT, payload_json LONGTEXT NOT NULL,
      last_synced_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_meta_adset (tenant_id, meta_adset_id), INDEX idx_meta_adsets_campaign (tenant_id, meta_campaign_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_creatives (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, meta_creative_id VARCHAR(100) NOT NULL, name VARCHAR(255), media_type VARCHAR(30),
      preview_url TEXT, payload_json LONGTEXT NOT NULL, last_synced_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_meta_creative (tenant_id, meta_creative_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_ads (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, meta_adset_id VARCHAR(100) NOT NULL, meta_creative_id VARCHAR(100), meta_ad_id VARCHAR(100) NOT NULL,
      name VARCHAR(255), configured_status VARCHAR(30), effective_status VARCHAR(30), payload_json LONGTEXT NOT NULL, last_synced_at DATETIME(3),
      created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), UNIQUE KEY uq_meta_ad (tenant_id, meta_ad_id), INDEX idx_meta_ads_adset (tenant_id, meta_adset_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_conversion_events (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, event_id VARCHAR(100) NOT NULL, event_name VARCHAR(80) NOT NULL,
      meta_campaign_id VARCHAR(100), meta_adset_id VARCHAR(100), meta_ad_id VARCHAR(100), ctwa_clid VARCHAR(255), lead_id VARCHAR(100), order_id VARCHAR(100),
      value_amount DECIMAL(18,2), currency VARCHAR(10), delivery_status VARCHAR(30) NOT NULL DEFAULT 'QUEUED', payload_json LONGTEXT NOT NULL,
      occurred_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), UNIQUE KEY uq_meta_conversion_event (tenant_id, event_id), INDEX idx_meta_conversion_attribution (tenant_id, ctwa_clid)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_sync_runs (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, run_type VARCHAR(40) NOT NULL, status VARCHAR(30) NOT NULL,
      cursor_value VARCHAR(512), started_at DATETIME(3) NOT NULL, completed_at DATETIME(3), records_seen INT NOT NULL DEFAULT 0, records_changed INT NOT NULL DEFAULT 0, error_json LONGTEXT, created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_meta_sync_runs_tenant (tenant_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS meta_action_audits (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, actor_id VARCHAR(100), action VARCHAR(100) NOT NULL, entity_type VARCHAR(40) NOT NULL, entity_meta_id VARCHAR(100),
      idempotency_key VARCHAR(128), request_json LONGTEXT, response_json LONGTEXT, outcome VARCHAR(30) NOT NULL, created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_meta_action_audit_tenant (tenant_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  ] : [
    `CREATE TABLE IF NOT EXISTS meta_ad_connections (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, business_id VARCHAR(100), page_id VARCHAR(100), instagram_actor_id VARCHAR(100), waba_id VARCHAR(100), token_health VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN', token_expires_at TIMESTAMPTZ, last_checked_at TIMESTAMPTZ, last_error TEXT, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id))`,
    `CREATE TABLE IF NOT EXISTS meta_ad_accounts (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, connection_id VARCHAR(64), meta_ad_account_id VARCHAR(100) NOT NULL, name VARCHAR(255), currency VARCHAR(10), account_status VARCHAR(40), spend_cap NUMERIC(18,2), funding_health VARCHAR(30) DEFAULT 'UNKNOWN', last_synced_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, meta_ad_account_id))`,
    `CREATE TABLE IF NOT EXISTS meta_campaigns (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, ad_account_id VARCHAR(100) NOT NULL, meta_campaign_id VARCHAR(100) NOT NULL, name VARCHAR(255) NOT NULL, objective VARCHAR(80), configured_status VARCHAR(30), effective_status VARCHAR(30), lifecycle_status VARCHAR(30) NOT NULL DEFAULT 'SYNCED', version_no INT NOT NULL DEFAULT 1, idempotency_key VARCHAR(128), payload_json TEXT NOT NULL, last_synced_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, meta_campaign_id), UNIQUE (tenant_id, idempotency_key))`,
    `CREATE TABLE IF NOT EXISTS meta_ad_sets (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, meta_campaign_id VARCHAR(100) NOT NULL, meta_adset_id VARCHAR(100) NOT NULL, name VARCHAR(255), configured_status VARCHAR(30), effective_status VARCHAR(30), daily_budget_minor BIGINT, targeting_json TEXT, payload_json TEXT NOT NULL, last_synced_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, meta_adset_id))`,
    `CREATE TABLE IF NOT EXISTS meta_creatives (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, meta_creative_id VARCHAR(100) NOT NULL, name VARCHAR(255), media_type VARCHAR(30), preview_url TEXT, payload_json TEXT NOT NULL, last_synced_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, meta_creative_id))`,
    `CREATE TABLE IF NOT EXISTS meta_ads (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, meta_adset_id VARCHAR(100) NOT NULL, meta_creative_id VARCHAR(100), meta_ad_id VARCHAR(100) NOT NULL, name VARCHAR(255), configured_status VARCHAR(30), effective_status VARCHAR(30), payload_json TEXT NOT NULL, last_synced_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, meta_ad_id))`,
    `CREATE TABLE IF NOT EXISTS meta_conversion_events (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, event_id VARCHAR(100) NOT NULL, event_name VARCHAR(80) NOT NULL, meta_campaign_id VARCHAR(100), meta_adset_id VARCHAR(100), meta_ad_id VARCHAR(100), ctwa_clid VARCHAR(255), lead_id VARCHAR(100), order_id VARCHAR(100), value_amount NUMERIC(18,2), currency VARCHAR(10), delivery_status VARCHAR(30) NOT NULL DEFAULT 'QUEUED', payload_json TEXT NOT NULL, occurred_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, event_id))`,
    `CREATE TABLE IF NOT EXISTS meta_sync_runs (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, run_type VARCHAR(40) NOT NULL, status VARCHAR(30) NOT NULL, cursor_value VARCHAR(512), started_at TIMESTAMPTZ NOT NULL, completed_at TIMESTAMPTZ, records_seen INT NOT NULL DEFAULT 0, records_changed INT NOT NULL DEFAULT 0, error_json TEXT, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS meta_action_audits (id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, actor_id VARCHAR(100), action VARCHAR(100) NOT NULL, entity_type VARCHAR(40) NOT NULL, entity_meta_id VARCHAR(100), idempotency_key VARCHAR(128), request_json TEXT, response_json TEXT, outcome VARCHAR(30) NOT NULL, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP)`
  ];
  for (const sql of metaDomainTables) await db.query(sql);

  // Commercial SaaS plans and per-workspace subscription lifecycle.
  const saasBillingTables = isMySql ? [
    `CREATE TABLE IF NOT EXISTS saas_plans (
      code VARCHAR(40) PRIMARY KEY, name VARCHAR(120) NOT NULL, description VARCHAR(500),
      monthly_price DECIMAL(12,2) NOT NULL DEFAULT 0, annual_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      trial_days INT NOT NULL DEFAULT 14, max_users INT NOT NULL DEFAULT 5, max_clients INT NOT NULL DEFAULT 1,
      max_ad_accounts INT NOT NULL DEFAULT 1, agency_plan BOOLEAN NOT NULL DEFAULT FALSE,
      active BOOLEAN NOT NULL DEFAULT TRUE, features_json LONGTEXT, created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS saas_subscriptions (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL UNIQUE, plan_code VARCHAR(40) NOT NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'TRIALING', billing_interval VARCHAR(12) NOT NULL DEFAULT 'monthly',
      trial_started_at DATETIME(3), trial_ends_at DATETIME(3), current_period_start DATETIME(3), current_period_end DATETIME(3),
      cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE, payment_provider VARCHAR(30), external_subscription_id VARCHAR(120),
      last_payment_status VARCHAR(30), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_saas_subscriptions_status_end (status, current_period_end)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ] : [
    `CREATE TABLE IF NOT EXISTS saas_plans (
      code VARCHAR(40) PRIMARY KEY, name VARCHAR(120) NOT NULL, description VARCHAR(500),
      monthly_price NUMERIC(12,2) NOT NULL DEFAULT 0, annual_price NUMERIC(12,2) NOT NULL DEFAULT 0,
      trial_days INT NOT NULL DEFAULT 14, max_users INT NOT NULL DEFAULT 5, max_clients INT NOT NULL DEFAULT 1,
      max_ad_accounts INT NOT NULL DEFAULT 1, agency_plan BOOLEAN NOT NULL DEFAULT FALSE,
      active BOOLEAN NOT NULL DEFAULT TRUE, features_json TEXT, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS saas_subscriptions (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
      plan_code VARCHAR(40) NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'TRIALING', billing_interval VARCHAR(12) NOT NULL DEFAULT 'monthly',
      trial_started_at TIMESTAMPTZ, trial_ends_at TIMESTAMPTZ, current_period_start TIMESTAMPTZ, current_period_end TIMESTAMPTZ,
      cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE, payment_provider VARCHAR(30), external_subscription_id VARCHAR(120),
      last_payment_status VARCHAR(30), created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )`,
  ];
  for (const sql of saasBillingTables) await db.query(sql);
  await ensureColumn('saas_plans', 'razorpay_monthly_plan_id', 'VARCHAR(120) NULL');
  await ensureColumn('saas_plans', 'razorpay_annual_plan_id', 'VARCHAR(120) NULL');
  await ensureColumn('saas_subscriptions', 'pending_plan_code', 'VARCHAR(40) NULL');
  await ensureColumn('saas_subscriptions', 'pending_billing_interval', 'VARCHAR(12) NULL');
  await ensureColumn('saas_subscriptions', 'pending_external_subscription_id', 'VARCHAR(120) NULL');

  const supportRequestTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS support_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, requester_id VARCHAR(100), requester_email VARCHAR(255),
        subject VARCHAR(200) NOT NULL, message TEXT NOT NULL, priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        status VARCHAR(20) NOT NULL DEFAULT 'OPEN', assigned_to VARCHAR(100), resolution_note TEXT,
        created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_support_requests_status_created (status, created_at), INDEX idx_support_requests_tenant (tenant_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS support_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, requester_id VARCHAR(100), requester_email VARCHAR(255),
        subject VARCHAR(200) NOT NULL, message TEXT NOT NULL, priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        status VARCHAR(20) NOT NULL DEFAULT 'OPEN', assigned_to VARCHAR(100), resolution_note TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      )`;
  await db.query(supportRequestTable);

  const operationalTables = isMySql ? [
    `CREATE TABLE IF NOT EXISTS leadsflow_records (
      id VARCHAR(100) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, phone VARCHAR(32) NOT NULL, payload_json LONGTEXT NOT NULL,
      created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_leadsflow_tenant_phone (tenant_id,phone), INDEX idx_leadsflow_tenant_created (tenant_id,created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS job_locks (lock_key VARCHAR(120) PRIMARY KEY, owner_id VARCHAR(64) NOT NULL, locked_until DATETIME(3) NOT NULL, updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_job_locks_locked_until (locked_until)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS rate_limit_buckets (
      bucket_key VARCHAR(160) PRIMARY KEY, window_start BIGINT NOT NULL, request_count INT NOT NULL, updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_rate_limit_updated (updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS platform_error_logs (
      id VARCHAR(64) PRIMARY KEY, request_id VARCHAR(100), tenant_id VARCHAR(50), actor_id VARCHAR(100), component VARCHAR(100) NOT NULL,
      method VARCHAR(10), route VARCHAR(255), status_code INT, message TEXT NOT NULL, stack_text LONGTEXT, details_json LONGTEXT,
      created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_platform_errors_created (created_at), INDEX idx_platform_errors_tenant (tenant_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS platform_alerts (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50), alert_key VARCHAR(255) NOT NULL, severity VARCHAR(20) NOT NULL, alert_type VARCHAR(60) NOT NULL,
      message TEXT NOT NULL, payload_json LONGTEXT, status VARCHAR(20) NOT NULL DEFAULT 'OPEN', first_seen_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      last_seen_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), acknowledged_at DATETIME(3), UNIQUE KEY uq_platform_alert_key (alert_key), INDEX idx_platform_alerts_status (status, last_seen_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ] : [
    `CREATE TABLE IF NOT EXISTS leadsflow_records (
      id VARCHAR(100) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      phone VARCHAR(32) NOT NULL, payload_json TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id,phone)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_leadsflow_tenant_created ON leadsflow_records (tenant_id,created_at)`,
    `CREATE TABLE IF NOT EXISTS job_locks (lock_key VARCHAR(120) PRIMARY KEY, owner_id VARCHAR(64) NOT NULL, locked_until TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS rate_limit_buckets (bucket_key VARCHAR(160) PRIMARY KEY, window_start BIGINT NOT NULL, request_count INT NOT NULL, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE INDEX IF NOT EXISTS idx_rate_limit_updated ON rate_limit_buckets (updated_at)`,
    `CREATE TABLE IF NOT EXISTS platform_error_logs (
      id VARCHAR(64) PRIMARY KEY, request_id VARCHAR(100), tenant_id VARCHAR(50), actor_id VARCHAR(100), component VARCHAR(100) NOT NULL,
      method VARCHAR(10), route VARCHAR(255), status_code INT, message TEXT NOT NULL, stack_text TEXT, details_json TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_platform_errors_created ON platform_error_logs (created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_platform_errors_tenant ON platform_error_logs (tenant_id, created_at)`,
    `CREATE TABLE IF NOT EXISTS platform_alerts (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50), alert_key VARCHAR(255) NOT NULL UNIQUE, severity VARCHAR(20) NOT NULL, alert_type VARCHAR(60) NOT NULL,
      message TEXT NOT NULL, payload_json TEXT, status VARCHAR(20) NOT NULL DEFAULT 'OPEN', first_seen_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      last_seen_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, acknowledged_at TIMESTAMPTZ
    )`,
    `CREATE INDEX IF NOT EXISTS idx_platform_alerts_status ON platform_alerts (status, last_seen_at)`,
  ];
  for (const sql of operationalTables) await db.query(sql);

  const approvalTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS campaign_approval_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, campaign_id VARCHAR(100) NOT NULL, ad_account_id VARCHAR(100) NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'PENDING', requester_id VARCHAR(100) NOT NULL, requester_email VARCHAR(255),
        reviewer_id VARCHAR(100), reviewer_email VARCHAR(255), reviewer_note TEXT,
        requested_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), reviewed_at DATETIME(3),
        INDEX idx_campaign_approval_tenant_status (tenant_id,status,requested_at), INDEX idx_campaign_approval_campaign (tenant_id,campaign_id,status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS campaign_approval_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        campaign_id VARCHAR(100) NOT NULL, ad_account_id VARCHAR(100) NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
        requester_id VARCHAR(100) NOT NULL, requester_email VARCHAR(255), reviewer_id VARCHAR(100), reviewer_email VARCHAR(255), reviewer_note TEXT,
        requested_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, reviewed_at TIMESTAMPTZ
      )`;
  await db.query(approvalTable);
  if (!isMySql) {
    await db.query('CREATE INDEX IF NOT EXISTS idx_campaign_approval_tenant_status ON campaign_approval_requests (tenant_id,status,requested_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_campaign_approval_campaign ON campaign_approval_requests (tenant_id,campaign_id,status)');
  }

  const googleAdsPublishRequestsTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS google_ads_publish_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, idempotency_key VARCHAR(128) NOT NULL,
        status VARCHAR(24) NOT NULL, response_json LONGTEXT, error_text TEXT,
        created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        UNIQUE KEY uq_google_ads_publish_tenant_key (tenant_id,idempotency_key), INDEX idx_google_ads_publish_status (tenant_id,status,updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS google_ads_publish_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        idempotency_key VARCHAR(128) NOT NULL, status VARCHAR(24) NOT NULL, response_json TEXT, error_text TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (tenant_id,idempotency_key)
      )`;
  await db.query(googleAdsPublishRequestsTable);
  if (!isMySql) await db.query('CREATE INDEX IF NOT EXISTS idx_google_ads_publish_status ON google_ads_publish_requests (tenant_id,status,updated_at)');

  const googleApprovalTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS google_campaign_approval_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, customer_id VARCHAR(10) NOT NULL, campaign_id VARCHAR(64) NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'PENDING', requester_id VARCHAR(100) NOT NULL, requester_email VARCHAR(255),
        reviewer_id VARCHAR(100), reviewer_email VARCHAR(255), reviewer_note TEXT,
        requested_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), reviewed_at DATETIME(3),
        INDEX idx_google_campaign_approval_tenant_status (tenant_id,status,requested_at), INDEX idx_google_campaign_approval_campaign (tenant_id,customer_id,campaign_id,status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS google_campaign_approval_requests (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        customer_id VARCHAR(10) NOT NULL, campaign_id VARCHAR(64) NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
        requester_id VARCHAR(100) NOT NULL, requester_email VARCHAR(255), reviewer_id VARCHAR(100), reviewer_email VARCHAR(255), reviewer_note TEXT,
        requested_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, reviewed_at TIMESTAMPTZ
      )`;
  await db.query(googleApprovalTable);
  if (!isMySql) {
    await db.query('CREATE INDEX IF NOT EXISTS idx_google_campaign_approval_tenant_status ON google_campaign_approval_requests (tenant_id,status,requested_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_google_campaign_approval_campaign ON google_campaign_approval_requests (tenant_id,customer_id,campaign_id,status)');
  }

  const billingWebhookEventsTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS billing_webhook_events (
        event_id VARCHAR(128) PRIMARY KEY, event_type VARCHAR(80) NOT NULL, payload_sha256 CHAR(64) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING', attempts INT NOT NULL DEFAULT 1, last_error TEXT,
        received_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), processed_at DATETIME(3),
        INDEX idx_billing_webhooks_state (status,updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS billing_webhook_events (
        event_id VARCHAR(128) PRIMARY KEY, event_type VARCHAR(80) NOT NULL, payload_sha256 CHAR(64) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING', attempts INTEGER NOT NULL DEFAULT 1, last_error TEXT,
        received_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, processed_at TIMESTAMPTZ
      )`;
  await db.query(billingWebhookEventsTable);
  if (!isMySql) await db.query('CREATE INDEX IF NOT EXISTS idx_billing_webhooks_state ON billing_webhook_events (status,updated_at)');

  const mfaChallengesTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS user_mfa_challenges (
        jti VARCHAR(64) PRIMARY KEY, user_id VARCHAR(100) NOT NULL, expires_at DATETIME(3) NOT NULL, used_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_user_mfa_challenge_expiry (expires_at,used_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS user_mfa_challenges (
        jti VARCHAR(64) PRIMARY KEY, user_id VARCHAR(100) NOT NULL, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      )`;
  await db.query(mfaChallengesTable);
  if (!isMySql) await db.query('CREATE INDEX IF NOT EXISTS idx_user_mfa_challenge_expiry ON user_mfa_challenges (expires_at,used_at)');

  const mfaRecoveryCodesTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS user_mfa_recovery_codes (
        id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(100) NOT NULL, code_hash CHAR(64) NOT NULL UNIQUE,
        used_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_user_mfa_recovery_user (user_id,used_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS user_mfa_recovery_codes (
        id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(100) NOT NULL, code_hash CHAR(64) NOT NULL UNIQUE,
        used_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      )`;
  await db.query(mfaRecoveryCodesTable);
  if (!isMySql) await db.query('CREATE INDEX IF NOT EXISTS idx_user_mfa_recovery_user ON user_mfa_recovery_codes (user_id,used_at)');

  if (isMySql) {
    await db.query(`CREATE TABLE IF NOT EXISTS campaign_automation_rules (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, ad_account_id VARCHAR(100) NOT NULL,
      campaign_id VARCHAR(100) NOT NULL, spend_threshold NUMERIC(12,2) NOT NULL, enabled BOOLEAN NOT NULL DEFAULT FALSE,
      conditions_json LONGTEXT, condition_operator VARCHAR(8) NOT NULL DEFAULT 'AND',
      created_by VARCHAR(100), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_campaign_rules_tenant (tenant_id,enabled)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await db.query(`CREATE TABLE IF NOT EXISTS campaign_automation_executions (
      id VARCHAR(64) PRIMARY KEY, rule_id VARCHAR(64) NOT NULL, tenant_id VARCHAR(50) NOT NULL,
      idempotency_key VARCHAR(200) NOT NULL UNIQUE, status VARCHAR(24) NOT NULL, metrics_json LONGTEXT,
      message TEXT, executed_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_campaign_rule_exec_tenant (tenant_id,executed_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } else {
    await db.query(`CREATE TABLE IF NOT EXISTS campaign_automation_rules (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      ad_account_id VARCHAR(100) NOT NULL, campaign_id VARCHAR(100) NOT NULL, spend_threshold NUMERIC(12,2) NOT NULL,
      conditions_json TEXT, condition_operator VARCHAR(8) NOT NULL DEFAULT 'AND',
      enabled BOOLEAN NOT NULL DEFAULT FALSE, created_by VARCHAR(100), created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )`);
    await db.query('CREATE INDEX IF NOT EXISTS idx_campaign_rules_tenant ON campaign_automation_rules (tenant_id,enabled)');
    await db.query(`CREATE TABLE IF NOT EXISTS campaign_automation_executions (
      id VARCHAR(64) PRIMARY KEY, rule_id VARCHAR(64) NOT NULL REFERENCES campaign_automation_rules(id) ON DELETE CASCADE,
      tenant_id VARCHAR(50) NOT NULL, idempotency_key VARCHAR(200) NOT NULL UNIQUE, status VARCHAR(24) NOT NULL,
      metrics_json TEXT, message TEXT, executed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )`);
    await db.query('CREATE INDEX IF NOT EXISTS idx_campaign_rule_exec_tenant ON campaign_automation_executions (tenant_id,executed_at)');
  }

  // Existing installations keep the original stop-loss columns and receive
  // additive condition fields so old rules remain readable and executable.
  await ensureColumn('campaign_automation_rules', 'conditions_json', isMySql ? 'LONGTEXT NULL' : 'TEXT NULL');
  await ensureColumn('campaign_automation_rules', 'condition_operator', "VARCHAR(8) NOT NULL DEFAULT 'AND'");

  const invitationTables = isMySql ? [
    `CREATE TABLE IF NOT EXISTS team_invitations (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, invited_by VARCHAR(100), email VARCHAR(255) NOT NULL, full_name VARCHAR(100), role VARCHAR(30) NOT NULL,
      token_hash VARCHAR(128) NOT NULL UNIQUE, status VARCHAR(20) NOT NULL DEFAULT 'PENDING', expires_at DATETIME(3) NOT NULL,
      accepted_at DATETIME(3), created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_team_invites_tenant (tenant_id,status), INDEX idx_team_invites_email (email,status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS user_ad_account_access (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, user_id VARCHAR(100) NOT NULL, ad_account_id VARCHAR(100) NOT NULL,
      can_read BOOLEAN NOT NULL DEFAULT TRUE, can_edit BOOLEAN NOT NULL DEFAULT FALSE, can_publish BOOLEAN NOT NULL DEFAULT FALSE,
      created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE KEY uq_user_ad_asset (tenant_id,user_id,ad_account_id), INDEX idx_user_ad_account (user_id,ad_account_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ] : [
    `CREATE TABLE IF NOT EXISTS team_invitations (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, invited_by VARCHAR(100), email VARCHAR(255) NOT NULL, full_name VARCHAR(100), role VARCHAR(30) NOT NULL,
      token_hash VARCHAR(128) NOT NULL UNIQUE, status VARCHAR(20) NOT NULL DEFAULT 'PENDING', expires_at TIMESTAMPTZ NOT NULL,
      accepted_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_team_invites_tenant ON team_invitations (tenant_id,status)`,
    `CREATE INDEX IF NOT EXISTS idx_team_invites_email ON team_invitations (email,status)`,
    `CREATE TABLE IF NOT EXISTS user_ad_account_access (
      id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, user_id VARCHAR(100) NOT NULL, ad_account_id VARCHAR(100) NOT NULL,
      can_read BOOLEAN NOT NULL DEFAULT TRUE, can_edit BOOLEAN NOT NULL DEFAULT FALSE, can_publish BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id,user_id,ad_account_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_user_ad_account ON user_ad_account_access (user_id,ad_account_id)`,
  ];
  for (const sql of invitationTables) await db.query(sql);

  const googleAccountAccessTable = isMySql
    ? `CREATE TABLE IF NOT EXISTS user_google_account_access (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL, user_id VARCHAR(100) NOT NULL, customer_id VARCHAR(10) NOT NULL,
        can_read BOOLEAN NOT NULL DEFAULT TRUE, can_edit BOOLEAN NOT NULL DEFAULT FALSE, can_publish BOOLEAN NOT NULL DEFAULT FALSE,
        created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        UNIQUE KEY uq_user_google_asset (tenant_id,user_id,customer_id), INDEX idx_user_google_account (user_id,customer_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    : `CREATE TABLE IF NOT EXISTS user_google_account_access (
        id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(50) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, user_id VARCHAR(100) NOT NULL, customer_id VARCHAR(10) NOT NULL,
        can_read BOOLEAN NOT NULL DEFAULT TRUE, can_edit BOOLEAN NOT NULL DEFAULT FALSE, can_publish BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id,user_id,customer_id)
      )`;
  await db.query(googleAccountAccessTable);
  if (!isMySql) await db.query('CREATE INDEX IF NOT EXISTS idx_user_google_account ON user_google_account_access (user_id,customer_id)');

  // 7. Seed Default Tenants & Default Admin Users Idempotently
  // Demo identities are useful locally but must never be provisioned into a
  // customer production database.
  if (String(process.env.APP_ENV || '').toLowerCase() !== 'production') {
  console.log(`Syncing default tenants & admin credentials...`);
  if (isMySql) {
    await db.query(`
      INSERT INTO tenants (
        id, name, code, client_type, contact_person, email, phone, plan, status, monthly_budget,
        facebook_page, facebook_page_id, instagram_handle, instagram_actor_id,
        whatsapp_provider, aisensy_status, zkwa_status, zkwa_api_url,
        whatsapp_number, upi_id, upi_payee_name, zoom_meeting_url, created_at, updated_at
      ) VALUES 
      ('rta', 'Recruitment Training Academy', 'rta', 'META_ADS_WHATSAPP', 'Director of Growth', 'admin@rta.academy', '+917795783535', 'Enterprise (Growth)', 'ACTIVE', 45000.00, 'Recruitment Training Academy', '109283746592019', '@rta_academy', '178414000000000', 'aisensy', 'CONNECTED_LIVE', 'READY_TO_CONNECT', 'http://localhost:3002', '917795783535', 'recruitmenttrainingacademy@icici', 'Recruitment Training Academy', 'https://us02web.zoom.us/j/89441202818', NOW(), NOW()),
      ('smeram', 'Smeram Retail & E-Commerce', 'smeram', 'META_ADS_ONLY', 'Suresh Menon', 'admin@smeram.com', '+919741234567', 'Meta Ads Direct Pro', 'ACTIVE', 35000.00, 'Smeram Official Fashion & Retail', '108492019482910', '@smeram_store', '178414059281729', 'none', 'NOT_REQUIRED', 'NOT_REQUIRED', 'http://localhost:3002', '', 'smeram@icici', 'Smeram Retail Store', '', NOW(), NOW()),
      ('talenthire', 'TalentHire Global Solutions', 'talenthire', 'META_ADS_WHATSAPP', 'Aditi Sharma', 'aditi@talenthire.io', '+919811223344', 'Growth Pro', 'ACTIVE', 25000.00, 'TalentHire Global', '104829104928172', '@talenthire_jobs', '', 'zkwaconnect', 'READY_TO_CONNECT', 'CONNECTED_LIVE', 'http://localhost:3002', '919811223344', 'talenthire@icici', 'TalentHire Global', 'https://us02web.zoom.us/j/89441202818', NOW(), NOW())
      ON DUPLICATE KEY UPDATE 
        name = VALUES(name),
        client_type = VALUES(client_type),
        facebook_page = VALUES(facebook_page),
        facebook_page_id = VALUES(facebook_page_id),
        instagram_handle = VALUES(instagram_handle),
        instagram_actor_id = VALUES(instagram_actor_id),
        updated_at = NOW();
    `);

    await db.query(`
      INSERT INTO admin_users (
        id, tenant_id, email, password_hash, full_name, role, status, created_at, updated_at
      ) VALUES 
      (1, NULL, 'superadmin@zkengine.io', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'SaaS Super Admin', 'SUPERADMIN', 'ACTIVE', NOW(), NOW()),
      (2, 'rta', 'admin@rta.academy', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'RTA Administrator', 'CLIENT_ADMIN', 'ACTIVE', NOW(), NOW()),
      (3, 'talenthire', 'admin@talenthire.io', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'TalentHire Administrator', 'CLIENT_ADMIN', 'ACTIVE', NOW(), NOW()),
      (4, 'smeram', 'admin@smeram.com', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'Smeram Store Admin', 'CLIENT_ADMIN', 'ACTIVE', NOW(), NOW())
      ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), role = VALUES(role), tenant_id = VALUES(tenant_id), updated_at = NOW();
    `);
  } else {
    await db.query(`
      INSERT INTO tenants (
        id, name, code, client_type, contact_person, email, phone, plan, status, monthly_budget,
        facebook_page, facebook_page_id, instagram_handle, instagram_actor_id,
        whatsapp_provider, aisensy_status, zkwa_status, zkwa_api_url,
        whatsapp_number, upi_id, upi_payee_name, zoom_meeting_url, created_at, updated_at
      ) VALUES 
      ('rta', 'Recruitment Training Academy', 'rta', 'META_ADS_WHATSAPP', 'Director of Growth', 'admin@rta.academy', '+917795783535', 'Enterprise (Growth)', 'ACTIVE', 45000.00, 'Recruitment Training Academy', '109283746592019', '@rta_academy', '178414000000000', 'aisensy', 'CONNECTED_LIVE', 'READY_TO_CONNECT', 'http://localhost:3002', '917795783535', 'recruitmenttrainingacademy@icici', 'Recruitment Training Academy', 'https://us02web.zoom.us/j/89441202818', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      ('smeram', 'Smeram Retail & E-Commerce', 'smeram', 'META_ADS_ONLY', 'Suresh Menon', 'admin@smeram.com', '+919741234567', 'Meta Ads Direct Pro', 'ACTIVE', 35000.00, 'Smeram Official Fashion & Retail', '108492019482910', '@smeram_store', '178414059281729', 'none', 'NOT_REQUIRED', 'NOT_REQUIRED', 'http://localhost:3002', '', 'smeram@icici', 'Smeram Retail Store', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      ('talenthire', 'TalentHire Global Solutions', 'talenthire', 'META_ADS_WHATSAPP', 'Aditi Sharma', 'aditi@talenthire.io', '+919811223344', 'Growth Pro', 'ACTIVE', 25000.00, 'TalentHire Global', '104829104928172', '@talenthire_jobs', '', 'zkwaconnect', 'READY_TO_CONNECT', 'CONNECTED_LIVE', 'http://localhost:3002', '919811223344', 'talenthire@icici', 'TalentHire Global', 'https://us02web.zoom.us/j/89441202818', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET 
        name = EXCLUDED.name,
        client_type = EXCLUDED.client_type,
        facebook_page = EXCLUDED.facebook_page,
        facebook_page_id = EXCLUDED.facebook_page_id,
        instagram_handle = EXCLUDED.instagram_handle,
        instagram_actor_id = EXCLUDED.instagram_actor_id,
        whatsapp_provider = EXCLUDED.whatsapp_provider,
        plan = EXCLUDED.plan,
        status = EXCLUDED.status,
        monthly_budget = EXCLUDED.monthly_budget,
        updated_at = CURRENT_TIMESTAMP;
    `);

    await db.query(`
      INSERT INTO admin_users (
        id, tenant_id, email, password_hash, full_name, role, status, created_at, updated_at
      ) VALUES 
      (1, NULL, 'superadmin@zkengine.io', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'SaaS Super Admin', 'SUPERADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (2, 'rta', 'admin@rta.academy', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'RTA Administrator', 'CLIENT_ADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (3, 'talenthire', 'admin@talenthire.io', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'TalentHire Administrator', 'CLIENT_ADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (4, 'smeram', 'admin@smeram.com', 'c0ffeec0ffeec0ffeec0ffeec0ffee12:9fd46f7e2276a1e200e41d4b706b0287a6a1b722d006aa1d3dbccf8c6b3d826f326757f27fe54d307a7e4d9d375ed0808db9ece3a6c0878cd13e8c9203949d60', 'Smeram Store Admin', 'CLIENT_ADMIN', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT (email) DO UPDATE SET 
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        tenant_id = EXCLUDED.tenant_id,
        updated_at = CURRENT_TIMESTAMP;
    `);

    await db.query(`SELECT setval(pg_get_serial_sequence('admin_users', 'id'), COALESCE((SELECT MAX(id) FROM admin_users), 1));`);
  }

  // 8. Seed sample leads for Smeram if not present
  try {
    const smeramLeadsRes = await db.query(`SELECT COUNT(*) as count FROM leads WHERE tenant_id = 'smeram'`);
    const smeramCount = Number(smeramLeadsRes.rows[0]?.count || 0);
    if (smeramCount === 0) {
      console.log(`Seeding sample Meta Ads direct retail leads for Smeram...`);
      const sampleLeads = [
        { phone: '919876500001', name: 'Aarav Patel', email: 'aarav.p@gmail.com', source: 'Instagram Direct', campaign: 'SMERAM_FESTIVE' },
        { phone: '919876500002', name: 'Ananya Roy', email: 'ananya.roy@yahoo.com', source: 'Instagram Reels', campaign: 'SMERAM_REELS' },
        { phone: '919876500003', name: 'Rohan Deshmukh', email: 'rohan.d@gmail.com', source: 'Facebook Shop', campaign: 'SMERAM_FB_PAGE' },
        { phone: '919876500004', name: 'Pooja Hegde', email: 'pooja.h@outlook.com', source: 'Instagram Stories', campaign: 'SMERAM_STORIES' },
        { phone: '919876500005', name: 'Vikram Sethi', email: 'vikram.sethi@gmail.com', source: 'Facebook Carousel', campaign: 'SMERAM_CAROUSEL' }
      ];
      for (const sl of sampleLeads) {
        if (isMySql) {
          await db.query(`
            INSERT INTO leads (tenant_id, phone_number, full_name, email, lead_source, source_campaign, status, created_at, updated_at)
            VALUES ('smeram', $1, $2, $3, $4, $5, 'REGISTERED', NOW(), NOW())
          `, [sl.phone, sl.name, sl.email, sl.source, sl.campaign]);
        } else {
          await db.query(`
            INSERT INTO leads (tenant_id, phone_number, full_name, email, lead_source, source_campaign, status, created_at, updated_at)
            VALUES ('smeram', $1, $2, $3, $4, $5, 'REGISTERED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (tenant_id, phone_number) DO UPDATE SET full_name = EXCLUDED.full_name;
          `, [sl.phone, sl.name, sl.email, sl.source, sl.campaign]);
        }
      }
      console.log(`  [SEEDED] 5 Smeram Meta Ads retail leads added.`);
    }
  } catch (err) {
    console.warn(`Could not seed Smeram sample leads:`, err.message);
  }

  } else {
    console.log('Skipping demo tenants, passwords and sample leads in production.');
  }

  console.log(`=======================================================`);
  console.log(`Migration & Patch Completed Successfully for ${db.client.toUpperCase()}!`);
  if (String(process.env.APP_ENV || '').toLowerCase() !== 'production') {
    console.log(`Default demo identities were seeded for local development only.`);
  } else {
    console.log(`Production: create tenant administrators through the onboarding flow.`);
  }
  console.log(`=======================================================`);
}

(async () => {
  try {
    await runMigration();
  } catch (err) {
    console.error(`[MIGRATION ERROR] Failed on ${db.client}:`, err);
    process.exitCode = 1;
  } finally {
    if (db && db.close) await db.close();
  }
})();

