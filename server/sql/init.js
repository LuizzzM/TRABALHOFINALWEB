// Cria tabelas, sequências e triggers no banco: npm run db:init
const fs = require('fs');
const path = require('path');
const { pool } = require('../db');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Banco inicializado: plano_basico, plano_premium, plano_pro, verificacao + triggers.');
  await pool.end();
})().catch((e) => { console.error('Erro ao inicializar:', e.message); process.exit(1); });
