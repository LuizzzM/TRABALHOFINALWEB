const router = require('express').Router();
const c = require('../controllers/compraController');

router.get('/planos', c.listarPlanos);
router.post('/compras', c.criarCompra);
router.post('/compras/:id/confirmar', c.confirmarCompra);
router.get('/compras/:id/verificacao', c.buscarVerificacao);

module.exports = router;
