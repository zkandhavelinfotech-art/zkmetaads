// lib/dbPublish.js
// SQL Publish & Database Migration Center
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

function getDbStatus() {
  const activeClient = (process.env.DB_CLIENT || 'mysql').toLowerCase() === 'postgres' ? 'postgres' : 'mysql';
  const rootDir = path.resolve(__dirname, '..');
  const mysqlSchemaPath = path.join(rootDir, 'schema.mysql.sql');
  const pgSchemaPath = path.join(rootDir, 'schema.postgres.sql');

  return {
    success: true,
    activeClient,
    environment: process.env.NODE_ENV || 'development',
    mysql: {
      configured: Boolean(process.env.MYSQL_URL),
      schemaFile: 'schema.mysql.sql',
      schemaExists: fs.existsSync(mysqlSchemaPath),
      sizeBytes: fs.existsSync(mysqlSchemaPath) ? fs.statSync(mysqlSchemaPath).size : 0,
      modifiedAt: fs.existsSync(mysqlSchemaPath) ? fs.statSync(mysqlSchemaPath).mtime.toISOString() : null,
    },
    postgres: {
      configured: Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL),
      schemaFile: 'schema.postgres.sql',
      schemaExists: fs.existsSync(pgSchemaPath),
      sizeBytes: fs.existsSync(pgSchemaPath) ? fs.statSync(pgSchemaPath).size : 0,
      modifiedAt: fs.existsSync(pgSchemaPath) ? fs.statSync(pgSchemaPath).mtime.toISOString() : null,
    },
  };
}

function getSchemaFilePath(client = 'mysql') {
  const targetClient = String(client || 'mysql').toLowerCase() === 'postgres' ? 'postgres' : 'mysql';
  const rootDir = path.resolve(__dirname, '..');
  const fileName = `schema.${targetClient}.sql`;
  const filePath = path.join(rootDir, fileName);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Schema file ${fileName} does not exist on server.`);
  }
  return { filePath, fileName, targetClient };
}

function runDbAction({ action = 'migrate', client } = {}) {
  return new Promise((resolve) => {
    const targetClient = String(client || process.env.DB_CLIENT || 'mysql').toLowerCase() === 'postgres' ? 'postgres' : 'mysql';
    const rootDir = path.resolve(__dirname, '..');
    let script = 'migrations/migrate.js';
    let args = [`--client=${targetClient}`];

    if (action === 'setup') {
      script = 'init-db.js';
      args = [`--client=${targetClient}`];
    } else if (action === 'reset') {
      script = 'init-db.js';
      args = [`--client=${targetClient}`, '--reset'];
    }

    const scriptPath = path.join(rootDir, script);

    execFile(
      process.execPath,
      [scriptPath, ...args],
      {
        cwd: rootDir,
        env: { ...process.env, DB_CLIENT: targetClient },
        timeout: 60000,
      },
      (err, stdout, stderr) => {
        resolve({
          success: !err,
          action,
          client: targetClient,
          output: (stdout || '') + (stderr ? `\n[STDERR]\n${stderr}` : ''),
          error: err ? err.message : null,
          executedAt: new Date().toISOString(),
        });
      }
    );
  });
}

module.exports = {
  getDbStatus,
  getSchemaFilePath,
  runDbAction,
};

