require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { ensureAdmin } = require('./src/auth');
const { DIR: UPLOADS } = require('./src/upload');
require('./src/seed')();
ensureAdmin();

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
const origins = (process.env.CORS_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: origins.includes('*') ? true : origins }));
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(UPLOADS, { maxAge: '7d' }));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api', require('./src/routes/public'));

if (String(process.env.SERVE_FRONTEND).toLowerCase() === 'true') app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((err, req, res, next) => { // multer / JSON errors
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400);
  res.status(status).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 80 MB).' : err.message || 'Something went wrong.' });
});
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`SOFTLINK API running on http://localhost:${port}`));
