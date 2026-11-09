// Creates the database (if missing) and applies the full latest schema for MySQL or PostgreSQL.
// Supports: node init-db.js [--reset] [--client=mysql|postgres]
require('dotenv').config();
const fs = require('fs');
const path = require('path');

// CLI overrides for client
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
const client = targetClient === 'mysql' ? 'mysql' : 'postgres';
const schemaFile = path.join(__dirname, `schema.${client}.sql`);
const reset = process.argv.includes('--reset');

// Child tables first so foreign keys don't block the drop. reminder_queue is legacy v0.4.
const TABLES = [
  'lms_progress_events',
  'lead_events',
  'inbound_messages',
  'scheduled_messages',
  'enrollments',
  'webinar_registrations',
  'reminder_queue',
  'webinar_sessions',
  'lead_tags',
  'leads',
  'admin_users',
  'tenants',
  'app_settings',
];

async function createDatabaseIfMissing() {
  if (client === 'postgres') {
    const { Client } = require('pg');
    const url = new URL(
      process.env.POSTGRES_URL ||
        process.env.DATABASE_URL ||
        'postgresql://postgres:postgres@localhost:5432/rta_funnel'
    );
    const dbName = decodeURIComponent(url.pathname.slice(1));
    url.pathname = '/postgres';
    const admin = new Client({ connectionString: url.toString() });
    await admin.connect();
    try {
      const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
      if (!exists.rows.length) {
        await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
        console.log(`[DB INIT] Created PostgreSQL database "${dbName}"`);
      }
    } finally {
      await admin.end();
    }
  } else {
    const mysql = require('mysql2/promise');
    const url = new URL(process.env.MYSQL_URL || 'mysql://root:root@localhost:3306/rta_funnel');
    const dbName = decodeURIComponent(url.pathname.slice(1));
    url.pathname = '/';
    const admin = await mysql.createConnection(url.toString());
    try {
      await admin.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/`/g, '``')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      console.log(`[DB INIT] Verified/Created MySQL database \`${dbName}\``);
    } finally {
      await admin.end();
    }
  }
}

function splitSqlStatements(sqlText) {
  const cleaned = sqlText.replace(/\/\*[\s\S]*?\*\//g, '');
  const rawParts = cleaned.split(';');
  const statements = [];
  for (let part of rawParts) {
    const trimmed = part
      .split('\n')
      .map((line) => (line.trim().startsWith('--') ? '' : line))
      .join('\n')
      .trim();
    if (trimmed.length > 0) {
      statements.push(trimmed);
    }
  }
  return statements;
}

(async () => {
  let db;
  try {
    console.log(`[DB INIT] Target Database: ${client.toUpperCase()}`);
    await createDatabaseIfMissing();

    // Load db adapter
    db = require('./db');

    if (reset) {
      console.log(`[DB INIT] --reset requested. Dropping existing tables...`);
      if (client === 'mysql') {
        await db.query('SET FOREIGN_KEY_CHECKS = 0');
        for (const table of TABLES) {
          await db.query(`DROP TABLE IF EXISTS \`${table}\``);
        }
        await db.query('SET FOREIGN_KEY_CHECKS = 1');
      } else {
        for (const table of TABLES) {
          await db.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
        }
      }
      console.log(`[DB INIT] Dropped all tables cleanly in ${client}.`);
    }

    if (!fs.existsSync(schemaFile)) {
      throw new Error(`Schema file not found at: ${schemaFile}`);
    }

    const rawSql = fs.readFileSync(schemaFile, 'utf8').replace(/^\uFEFF/, '');
    const statements = splitSqlStatements(rawSql);

    console.log(`[DB INIT] Executing ${statements.length} schema statements from ${path.basename(schemaFile)}...`);

    for (let i = 0; i < statements.length; i++) {
      const sql = statements[i];
      try {
        await db.query(sql);
      } catch (stmtErr) {
        console.error(`[DB INIT] Error on statement #${i + 1}:\n${sql.slice(0, 120)}...\nError:`, stmtErr.message);
        throw stmtErr;
      }
    }

    console.log(`[DB INIT] Schema & Seeds successfully applied to ${client.toUpperCase()}!`);
    console.log(`[DB INIT] Default superadmin: superadmin@zkengine.io / Admin@123456`);
    console.log(`[DB INIT] Default tenant admins: admin@rta.academy / Admin@123456, admin@talenthire.io / Admin@123456`);
  } catch (err) {
    console.error(`[DB INIT ERROR] Setup failed for ${client}:`, err);
    process.exitCode = 1;
  } finally {
    if (db) await db.close();
  }
})();
