// Teste automático: adiciona pagamentos e diz se a requisição CHEGOU ao banco, foi CORROMPIDA ou RECUSADA.
// Uso: npm test   (o servidor precisa estar rodando: npm start)
require('dotenv').config();
const { pool } = require('../db');
const { gerarChecksum } = require('../controllers/compraController');
const BASE = process.env.API_BASE || `http://localhost:${process.env.PORT || 3000}/api`;

async function testarPagamento(nome, corpo) {
  const r = await fetch(`${BASE}/compras`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
  });
  const json = await r.json();
  let resultado;
  if (r.status === 201) {
    // Confere no banco: a compra e a verificação (trigger) existem e o checksum bate?
    const { compra } = json;
    const tabela = { basico: 'plano_basico', premium: 'plano_premium', pro: 'plano_pro' }[corpo.plano];
    const { rows } = await pool.query(
      `SELECT p.usuario, p.metodo_pagamento, p.valor, p.checksum, v.confirmado
         FROM ${tabela} p JOIN verificacao v USING (id_compra) WHERE p.id_compra = $1`, [compra.id_compra]);
    const linha = rows[0];
    if (!linha) resultado = 'NÃO CHEGOU AO BANCO';
    else if (gerarChecksum(corpo.plano, linha.usuario, linha.metodo_pagamento, linha.valor) !== linha.checksum)
      resultado = 'CORROMPIDA NO BANCO';
    else {
      const c = await fetch(`${BASE}/compras/${compra.id_compra}/confirmar`, { method: 'POST' });
      resultado = c.ok ? `CHEGOU AO BANCO (${compra.id_compra}, confirmada)` : 'CHEGOU, mas não confirmou';
    }
  } else if (r.status === 422 || json.status === 'corrompida') resultado = `CORROMPIDA (${json.erro})`;
  else resultado = `RECUSADA (${json.erro})`;
  console.log(`- ${nome.padEnd(34)} -> ${resultado}`);
  return resultado;
}

(async () => {
  console.log('Teste de pagamentos em', BASE);
  const r = [];
  r.push(await testarPagamento('Básico / Cartão crédito', { plano: 'basico', usuario: 'Teste Auto', metodo: 'cartao', tipoCartao: 'credito' }));
  r.push(await testarPagamento('Premium / Pix', { plano: 'premium', usuario: 'Teste Auto', metodo: 'pix' }));
  r.push(await testarPagamento('Pro / Boleto', { plano: 'pro', usuario: 'Teste Auto', metodo: 'boleto' }));
  r.push(await testarPagamento('Checksum adulterado', { plano: 'pro', usuario: 'Teste Auto', metodo: 'pix', checksum: 'adulterado' }));
  r.push(await testarPagamento('Método inexistente (default)', { plano: 'basico', usuario: 'Teste Auto', metodo: 'cheque' }));
  await pool.end();
  const ok = r[0].startsWith('CHEGOU') && r[1].startsWith('CHEGOU') && r[2].startsWith('CHEGOU')
    && r[3].startsWith('CORROMPIDA') && r[4].startsWith('RECUSADA');
  console.log(ok ? '\nTODOS OS TESTES PASSARAM' : '\nALGUM TESTE FALHOU');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('Erro no teste:', e.message); process.exit(1); });
