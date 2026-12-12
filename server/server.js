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
      "script-src 'self' blob: https://js.arcgis.com https://cdnjs.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://js.arcgis.com",
      "font-src 'self' https://fonts.gstatic.com https://js.arcgis.com",
      "img-src 'self' data: blob: https://*.arcgis.com https://*.arcgisonline.com",
      "connect-src 'self' https://*.arcgis.com https://*.arcgisonline.com https://nedc-gis-ai-assistant.onrender.com",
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
app.use(['/server', '/node_modules', '/scripts'], (req, res) => res.status(404).end());
app.use(express.static(ROOT, { index: 'index.html', extensions: ['html'], dotfiles: 'ignore' }));

app.listen(PORT, () => console.log(`STIS portal running at http://localhost:${PORT}`));
