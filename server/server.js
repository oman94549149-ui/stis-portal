// Optional Node.js host for the STIS portal.
// Serves the static site with security headers and exposes /api/health.
// The portal itself needs no backend: every data source it uses is public.
const path = require('path');
const express = require('express');

const PORT = Number(process.env.PORT) || 3000;
const FEATURE_SERVICE = process.env.ARCGIS_FEATURE_SERVICE ||
  'https://services9.arcgis.com/hS9AefXbjCCacn5Q/arcgis/rest/services/NEDC_Transformer_Inspection_System/FeatureServer';
const ROOT = path.join(__dirname, '..');

const app = express();
app.disable('x-powered-by');

// Security headers. The CSP lists only the hosts the portal really uses.
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' blob: https://js.arcgis.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://js.arcgis.com",
      "font-src 'self' https://fonts.gstatic.com https://js.arcgis.com",
      "img-src 'self' data: blob: https://*.arcgis.com https://*.arcgisonline.com",
      "connect-src 'self' https://*.arcgis.com https://*.arcgisonline.com https://nedc-gis-ai-assistant.onrender.com https://api.groq.com https://generativelanguage.googleapis.com",
      "worker-src 'self' blob:",
      "frame-src https://*.arcgis.com https://survey123.arcgis.com https://experience.arcgis.com https://storymaps.arcgis.com https://nedc-gis-ai-assistant.onrender.com https://app.powerbi.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  });
  next();
});

// Health check: confirms the server is up and the ArcGIS feature service answers.
app.get('/api/health', async (req, res) => {
  const started = Date.now();
  try {
    const r = await fetch(`${FEATURE_SERVICE}/1/query?where=1%3D1&returnCountOnly=true&f=json`, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    res.json({ status: 'ok', arcgis: 'reachable', transformers: j.count, ms: Date.now() - started });
  } catch (e) {
    res.status(503).json({ status: 'degraded', arcgis: 'unreachable', error: e.message });
  }
});

// Never serve the server folder or installed packages.
// Optional AI endpoint for the STIS Assistant (provider "Portal server").
// The key stays on the server: set AI_API_KEY (and optionally AI_BASE_URL, AI_MODEL) in the environment.
app.post('/api/chat', express.json({ limit: '200kb' }), async (req, res) => {
  const key = process.env.AI_API_KEY;
  if (!key) return res.status(501).json({ error: 'AI_API_KEY is not set on the server' });
  const messages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-12) : null;
  if (!messages || !messages.every(m => ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')) {
    return res.status(400).json({ error: 'Invalid messages' });
  }
  try {
    const r = await fetch(process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'openai/gpt-oss-120b', messages, temperature: 0.2, max_tokens: Math.min(Number(req.body.max_tokens) || 900, 2000) }),
      signal: AbortSignal.timeout(60000)
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: j.error?.message || `Provider returned ${r.status}` });
    res.json({ content: j.choices?.[0]?.message?.content || '' });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

app.use(['/server', '/node_modules', '/scripts'], (req, res) => res.status(404).end());
app.use(express.static(ROOT, { index: 'index.html', extensions: ['html'], dotfiles: 'ignore' }));

app.listen(PORT, () => console.log(`STIS portal running at http://localhost:${PORT}`));
