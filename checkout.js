// ===== Compra de planos (Pacotes / Ver Pacotes -> Escolher Plano) =====
(function () {
  const API = window.location.protocol.startsWith('http') && window.location.port !== '3000'
    ? 'http://localhost:3000/api' : '/api';
  const PLANOS = { basico: ['Plano Básico', 79.9], premium: ['Plano Premium', 149.9], pro: ['Plano Pro', 399] };
  const NOMES_METODO = { credito: 'Cartão de Crédito', debito: 'Cartão de Débito', boleto: 'Boleto', pix: 'Pix' };
  const $ = (id) => document.getElementById(id);
  const modal = $('modal-compra');
  let planoAtual = null;

  function abrir(plano) {
    planoAtual = plano;
    $('checkout-plano').textContent = PLANOS[plano][0];
    $('checkout-valor').textContent = PLANOS[plano][1].toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    $('checkout-etapa-form').hidden = false;
    $('checkout-etapa-ok').hidden = true;
    $('form-compra').reset();
    modal.hidden = false;
    $('checkout-usuario').focus();
  }
  const fechar = () => { modal.hidden = true; };

  // Switch das opções de compra
  function lerMetodo(valor) {
    const [metodo, tipoCartao] = valor.split(':');
    switch (metodo) {
      case 'cartao':
        return { metodo, tipoCartao };            // nós filhos: crédito / débito
      case 'boleto':
      case 'pix':
        return { metodo };
      default:
        alert('Método de Pagamento Não Encontrado');
        return null;
    }
  }

  async function enviar(e) {
    e.preventDefault();
    const pagamento = lerMetodo($('checkout-metodo').value);
    if (!pagamento) return;
    const botao = e.target.querySelector('button[type=submit]');
    botao.disabled = true; botao.textContent = 'Enviando...';
    try {
      // 1ª requisição: grava a compra no banco e recebe a resposta
      const r1 = await fetch(`${API}/compras`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plano: planoAtual, usuario: $('checkout-usuario').value, ...pagamento }),
      });
      const compra = await r1.json();
      if (!r1.ok) throw new Error(compra.erro || 'Compra recusada');

      // 2ª requisição: ao exibir a tela de confirmação, confirma a verificação
      const r2 = await fetch(`${API}/compras/${encodeURIComponent(compra.compra.id_compra)}/confirmar`, { method: 'POST' });
      const conf = await r2.json();
      if (!r2.ok) throw new Error(conf.erro || 'Não foi possível confirmar');

      $('ok-id').textContent = conf.verificacao.id_compra;
      $('ok-usuario').textContent = conf.verificacao.usuario;
      $('ok-produto').textContent = conf.verificacao.nome_produto;
      $('ok-metodo').textContent = NOMES_METODO[compra.compra.metodo_pagamento];
      $('ok-status').textContent = conf.verificacao.confirmado ? 'Confirmado' : 'Não confirmado';
      $('checkout-etapa-form').hidden = true;
      $('checkout-etapa-ok').hidden = false;
    } catch (err) {
      alert('Erro na compra: ' + err.message);
    } finally {
      botao.disabled = false; botao.textContent = 'Finalizar compra';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-plano]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.plano)));
    $('form-compra').addEventListener('submit', enviar);
    modal.querySelector('.checkout-fechar').addEventListener('click', fechar);
    modal.addEventListener('click', (e) => { if (e.target === modal) fechar(); });
    modal.querySelector('.checkout-imprimir').addEventListener('click', () => window.print());
  });
})();
