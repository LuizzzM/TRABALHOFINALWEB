// Entrada detectada automaticamente pela Vercel; também funciona localmente.
const express = require('express');
const app = express();
app.use(require('./server/server'));
if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Tom Music: http://localhost:${port}`));
}
module.exports = app;
