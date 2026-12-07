require('dotenv').config();
const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Defina DATABASE_URL no arquivo server/.env');

const pool = new Pool({
  connectionString: url,
  ssl: /sslmode=require/.test(url) ? { rejectUnauthorized: false } : false,
});

module.exports = { pool, query: (text, params) => pool.query(text, params) };
