const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

app.disable('x-powered-by');

app.use('/data', express.static(path.join(ROOT, 'data')));
app.use('/assets', express.static(path.join(ROOT, 'public', 'assets')));

app.get('/favicon.ico', (_req, res) => {
  const pubFav = path.join(ROOT, 'public', 'favicon.ico');
  const rootFav = path.join(ROOT, 'favicon.ico');
  if (fs.existsSync(pubFav)) return res.sendFile(pubFav);
  if (fs.existsSync(rootFav)) return res.sendFile(rootFav);
  return res.status(204).end();
});

app.get('/styles.css', (_req, res) => res.sendFile(path.join(ROOT, 'styles.css')));
app.get('/app.js', (_req, res) => res.sendFile(path.join(ROOT, 'app.js')));
app.get('/', (_req, res) => res.sendFile(path.join(ROOT, 'index.html')));
app.get('/index.html', (_req, res) => res.sendFile(path.join(ROOT, 'index.html')));

// Fallback to index.html for unknown GET routes (excluding missing static data/asset files)
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/data/') || req.path.startsWith('/assets/')) {
    return res.status(404).json({ error: 'File not found' });
  }
  return res.sendFile(path.join(ROOT, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Shree Rang Avdhoot Sahitya running at http://${HOST}:${PORT}/`);
});
