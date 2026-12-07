const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..');
test('public contém páginas e mídia, não credenciais nem servidor', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts/prepare-public.js')]);
  for (const file of ['index.html', 'pacotes.html', 'checkout.js', 'checkout.css', 'images/logo11.png']) {
    assert.equal(fs.existsSync(path.join(root, 'public', file)), true, file);
  }
  for (const file of ['.env', 'server', 'server.js', 'package.json']) {
    assert.equal(fs.existsSync(path.join(root, 'public', file)), false, file);
  }
});
test('entrada Vercel atende páginas, planos e rejeita compra inválida sem banco', async () => {
  const app = require('../server.js');
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const url of ['/', '/pacotes', '/ver-pacotes', '/checkout.js']) {
      assert.equal((await fetch(base + url)).status, 200, url);
    }
    for (const url of ['/server/db.js', '/server/.env', '/package.json']) {
      assert.equal((await fetch(base + url)).status, 404, url);
    }
    const plans = await (await fetch(base + '/api/planos')).json();
    assert.deepEqual(plans.map(p => p.id), ['basico', 'premium', 'pro']);
    const refused = await fetch(base + '/api/compras', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plano: 'inexistente', usuario: 'Teste Vercel', metodo: 'pix' }),
    });
    assert.equal(refused.status, 400);
    assert.equal((await refused.json()).status, 'recusada');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
test('checkout publicado envia a compra para /api no mesmo domínio', async () => {
  const vm = require('node:vm');
  const callbacks = {};
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      hidden: true, value: id === 'checkout-metodo' ? 'pix' : 'Teste Vercel',
      reset() {}, focus() {}, addEventListener(event, handler) { callbacks[id + ':' + event] = handler; },
      querySelector() { return { addEventListener() {} }; },
    });
    return elements.get(id);
  };
  let requested;
  const context = {
    window: { location: { protocol: 'https:', port: '', hostname: 'tom.vercel.app' } },
    document: {
      getElementById: get,
      addEventListener(_event, handler) { handler(); },
      querySelectorAll() { return [{ dataset: { plano: 'basico' }, addEventListener(_event, handler) { callbacks['choose'] = handler; } }]; },
    },
    alert() {},
    async fetch(url) { requested = url; return { ok: false, async json() { return { erro: 'Teste sem banco' }; } }; },
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'checkout.js'), 'utf8'), context);
  callbacks['choose']();
  await callbacks['form-compra:submit']({ preventDefault() {}, target: { querySelector() { return {}; } } });
  assert.equal(requested, '/api/compras');
});
