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
  const pool = mysql.createPool({
    uri: process.env.MYSQL_URL || 'mysql://root:root@localhost:3306/rta_funnel',
    timezone: 'Z',
    connectionLimit: 10,
  });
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
