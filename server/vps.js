// Standalone host for the Vercel-style handlers in /api (used on the VPS).
// nginx serves client/dist and proxies /api/* here.
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3002;

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

const routes = {
  '/api/calculate': '../api/calculate',
  '/api/lagna-status': '../api/lagna-status',
  '/api/kp-subtable': '../api/kp-subtable',
  '/api/prokerala': '../api/prokerala',
  '/api/admin/login': '../api/admin/login',
  '/api/admin/calculations': '../api/admin/calculations',
};

for (const [route, file] of Object.entries(routes)) {
  const handler = require(file);
  app.all(route, async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      console.error(route, err);
      if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
  });
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(PORT, '127.0.0.1', () => console.log(`prashna-kundali API on 127.0.0.1:${PORT}`));
