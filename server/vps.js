// Standalone host for the Vercel-style handlers in /api (used on the VPS).
// nginx serves client/dist and proxies /api/* here.
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3002;

app.disable('x-powered-by');
app.set('trust proxy', 'loopback'); // nginx on the same host sets X-Forwarded-For
app.use(express.json({ limit: '100kb' }));

// ── Rate limits (in memory, per client IP) ─────────────────────────────
// A KP chart costs about 2 seconds of CPU, and the login must not be guessable.
function rateLimit({ windowMs, max, message }) {
  const hits = new Map(); // ip -> [timestamps]
  const sweep = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, list] of hits) {
      const kept = list.filter(t => t > cutoff);
      if (kept.length) hits.set(ip, kept); else hits.delete(ip);
    }
  }, windowMs);
  sweep.unref();

  return (req, res, next) => {
    if (req.method === 'OPTIONS') return next();
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const list = (hits.get(ip) || []).filter(t => t > now - windowMs);
    if (list.length >= max) {
      res.setHeader('Retry-After', Math.ceil((list[0] + windowMs - now) / 1000));
      return res.status(429).json({ error: message });
    }
    list.push(now);
    hits.set(ip, list);
    next();
  };
}

app.use('/api/calculate', rateLimit({
  windowMs: 60 * 1000, max: 12,
  message: 'Too many questions in a short time. Please wait a minute and try again.',
}));
app.use('/api/admin/login', rateLimit({
  windowMs: 15 * 60 * 1000, max: 8,
  message: 'Too many login attempts. Please try again in 15 minutes.',
}));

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
