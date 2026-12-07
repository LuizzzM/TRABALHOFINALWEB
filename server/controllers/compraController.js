const crypto = require('crypto');
const db = require('../db');

// Mapa fixo (whitelist) plano -> tabela: o nome da tabela nunca vem do usuário
const PLANOS = {
  basico:  { tabela: 'plano_basico',  nome: 'Plano Básico',  valor: 79.90 },
  premium: { tabela: 'plano_premium', nome: 'Plano Premium', valor: 149.90 },
  pro:     { tabela: 'plano_pro',     nome: 'Plano Pro',     valor: 399.00 },
};

const gerarChecksum = (plano, usuario, metodo, valor) =>
  crypto.createHash('sha256').update(`${plano}|${usuario}|${metodo}|${Number(valor).toFixed(2)}`).digest('hex');

// Switch de métodos de pagamento: Cartão -> Crédito/Débito, Boleto, Pix, default = não encontrado
function resolverMetodo(metodo, tipoCartao) {
  switch (metodo) {
    case 'cartao':
      switch (tipoCartao) {
        case 'credito': return 'credito';
        case 'debito':  return 'debito';
        default:        return null;
      }
    case 'boleto': return 'boleto';
    case 'pix':    return 'pix';
    default:       return null;
  }
}

// GET /api/planos
function listarPlanos(_req, res) {
  res.json(Object.entries(PLANOS).map(([id, p]) => ({ id, nome: p.nome, valor: p.valor })));
}

// POST /api/compras  — 1ª requisição: registra a compra (trigger cria a verificação)
async function criarCompra(req, res) {
  try {
    const { plano, usuario, metodo, tipoCartao, checksum } = req.body || {};
    const cfg = PLANOS[plano];
    if (!cfg) return res.status(400).json({ status: 'recusada', erro: 'Plano inválido' });

    const nomeUsuario = typeof usuario === 'string' ? usuario.trim() : '';
    if (nomeUsuario.length < 2 || nomeUsuario.length > 100)
      return res.status(400).json({ status: 'recusada', erro: 'Informe o nome do usuário (2 a 100 caracteres)' });

    const metodoFinal = resolverMetodo(metodo, tipoCartao);
    if (!metodoFinal) return res.status(400).json({ status: 'recusada', erro: 'Método de Pagamento Não Encontrado' });

    const soma = gerarChecksum(plano, nomeUsuario, metodoFinal, cfg.valor);
    // Se o cliente enviou um checksum, ele precisa bater: senão os dados foram corrompidos no caminho
    if (checksum && checksum !== soma)
      return res.status(422).json({ status: 'corrompida', erro: 'Dados da compra corrompidos (checksum não confere)' });

    const { rows } = await db.query(
      `INSERT INTO ${cfg.tabela} (usuario, metodo_pagamento, valor, checksum)
       VALUES ($1, $2, $3, $4) RETURNING id_compra, usuario, metodo_pagamento, valor, checksum, criado_em`,
      [nomeUsuario, metodoFinal, cfg.valor, soma],
    );
    const compra = rows[0];
    res.status(201).json({ status: 'recebida', plano: cfg.nome, compra });
  } catch (e) {
    console.error('[criarCompra]', e);
    res.status(500).json({ status: 'erro', erro: 'Falha ao salvar a compra no banco' });
  }
}

// POST /api/compras/:id/confirmar — 2ª requisição: enviada ao imprimir a tela de confirmação
async function confirmarCompra(req, res) {
  try {
    const { rows } = await db.query(
      `UPDATE verificacao SET confirmado = TRUE, confirmado_em = now()
       WHERE id_compra = $1 RETURNING id_compra, usuario, nome_produto, confirmado, confirmado_em`,
      [req.params.id],
    );
    if (!rows[0]) return res.status(404).json({ status: 'nao_encontrada', erro: 'Compra não encontrada' });
    res.json({ status: 'confirmada', verificacao: rows[0] });
  } catch (e) {
    console.error('[confirmarCompra]', e);
    res.status(500).json({ status: 'erro', erro: 'Falha ao confirmar a compra' });
  }
}

// GET /api/compras/:id/verificacao
async function buscarVerificacao(req, res) {
  try {
    const { rows } = await db.query(
      'SELECT id_compra, usuario, nome_produto, confirmado, confirmado_em FROM verificacao WHERE id_compra = $1',
      [req.params.id],
    );
    if (!rows[0]) return res.status(404).json({ status: 'nao_encontrada' });
    res.json(rows[0]);
  } catch (e) {
    console.error('[buscarVerificacao]', e);
    res.status(500).json({ status: 'erro' });
  }
}

module.exports = { PLANOS, gerarChecksum, resolverMetodo, listarPlanos, criarCompra, confirmarCompra, buscarVerificacao };
