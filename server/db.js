require('dotenv').config();
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { Pool } = require('pg');
let pool;
function getPool() {
  if (pool) return pool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Configure DATABASE_URL nas variáveis da Vercel ou em server/.env');
  pool = new Pool({
    connectionString: url,
    ssl: /sslmode=require/.test(url) ? { rejectUnauthorized: false } : false,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true,
  });
  pool.on('error', () => console.error('Conexão ociosa com o banco interrompida'));
  return pool;
}
module.exports = { get pool() { return getPool(); }, query: (text, params) => getPool().query(text, params) };
