require('dotenv').config();
// Database adapter: switch between PostgreSQL and MySQL with DB_CLIENT in .env.
// Write queries with Postgres-style $1, $2 placeholders; they are converted for MySQL.
const client = (process.env.DB_CLIENT || 'postgres').toLowerCase();

let query;
let insert;
let close;

if (client === 'postgres' || client === 'pg') {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString:
      process.env.POSTGRES_URL ||
      process.env.DATABASE_URL ||
      'postgresql://postgres:postgres@localhost:5432/rta_funnel',
  });

  query = async (sql, params = []) => {
    const res = await pool.query(sql, params);
    return { rows: res.rows, rowCount: res.rowCount };
  };
  // INSERT that returns the new row's id.
  insert = async (sql, params = []) => (await pool.query(`${sql} RETURNING id`, params)).rows[0].id;
  close = () => pool.end();
} else if (client === 'mysql') {
  const mysql = require('mysql2');
  const mysqlHost = process.env.MYSQL_HOST || process.env.DB_HOST;
  const mysqlUser = process.env.MYSQL_USER || process.env.DB_USER;
  const mysqlPassword = process.env.MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? '';
  const mysqlDatabase = process.env.MYSQL_DATABASE || process.env.DB_NAME || process.env.MYSQL_DB;
  const mysqlPort = Number(process.env.MYSQL_PORT || process.env.DB_PORT || 3306);
  const mysqlSsl = String(process.env.MYSQL_SSL || process.env.DB_SSL || '').toLowerCase() === 'true'
    ? { rejectUnauthorized: false }
    : undefined;
  const mysqlUrl = process.env.MYSQL_URL || (String(process.env.DATABASE_URL || '').startsWith('mysql') ? process.env.DATABASE_URL : '') || 'mysql://root:root@localhost:3306/rta_funnel';
  const parsedMysqlUrl = new URL(mysqlUrl);
  if (!['mysql:', 'mysql2:'].includes(parsedMysqlUrl.protocol)) {
    throw new Error('MYSQL_URL must use the mysql:// protocol.');
  }

  const poolConfig = mysqlHost && mysqlUser && mysqlDatabase
    ? {
        host: mysqlHost,
        port: mysqlPort,
        user: mysqlUser,
        password: mysqlPassword,
        database: mysqlDatabase,
        timezone: 'Z',
        connectionLimit: 10,
        ...(mysqlSsl ? { ssl: mysqlSsl } : {}),
      }
    : {
        host: parsedMysqlUrl.hostname,
        port: Number(parsedMysqlUrl.port || 3306),
        user: decodeURIComponent(parsedMysqlUrl.username),
        password: decodeURIComponent(parsedMysqlUrl.password),
        database: decodeURIComponent(parsedMysqlUrl.pathname.replace(/^\//, '')),
        timezone: 'Z',
        connectionLimit: 10,
        ...(mysqlSsl ? { ssl: mysqlSsl } : {}),
      };

  const pool = mysql.createPool(poolConfig);
  // Keep MySQL timestamps in UTC so they match the Date values passed from Node.
  pool.on('connection', (conn) => conn.query("SET time_zone = '+00:00'"));
  const promisePool = pool.promise();

  const run = async (sql, params) => {
    const ordered = [];
    const mysqlSql = sql.replace(/\$(\d+)/g, (_, n) => {
      ordered.push(params[Number(n) - 1]);
      return '?';
    });
    const [result] = await promisePool.query(mysqlSql, ordered);
    return result;
  };

  query = async (sql, params = []) => {
    const result = await run(sql, params);
    return Array.isArray(result)
      ? { rows: result, rowCount: result.length }
      : { rows: [], rowCount: result.affectedRows };
  };
  insert = async (sql, params = []) => (await run(sql, params)).insertId;
  close = () => promisePool.end();
} else {
  throw new Error(`Unsupported DB_CLIENT "${client}". Use "postgres" or "mysql".`);
}

// Unique-constraint violation (used for idempotent inserts / duplicate checks).
const isDuplicateError = (err) => err && (err.code === '23505' || err.code === 'ER_DUP_ENTRY');

module.exports = { client: client === 'pg' ? 'postgres' : client, query, insert, close, isDuplicateError };
