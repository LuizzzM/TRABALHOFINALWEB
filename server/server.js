require('dotenv').config();
const path = require('path');
const express = require('express');

const app = express();
app.use(express.json({ limit: '20kb' }));

app.use('/api', require('./routes/compras'));
app.use('/', require('./routes/paginas'));
app.use(express.static(path.join(__dirname, '..', 'public')));   // serve o site (index.html, pacotes.html...)

app.use((err, _req, res, _next) => {               // JSON inválido/corrompido
  console.error(err.message);
  res.status(400).json({ status: 'corrompida', erro: 'Requisição inválida ou corrompida' });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`Tom Music rodando em http://localhost:${PORT}`));
module.exports = app;
