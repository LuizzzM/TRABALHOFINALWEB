// Rotas das abas "Pacotes" (menu) e "Ver Pacotes" (botão da página inicial)
const path = require('path');
const router = require('express').Router();
const pagina = path.join(__dirname, '..', '..', 'public', 'pacotes.html');

router.get('/pacotes', (_req, res) => res.sendFile(pagina));
router.get('/ver-pacotes', (_req, res) => res.sendFile(pagina));

module.exports = router;
