const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const db = require('../db');

const limiter = (max, minutes) => rateLimit({ windowMs: minutes * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please try again later.' } });
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

router.get('/projects', (req, res) => res.json(db.data.projects.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))));
router.get('/clients', (req, res) => res.json(db.data.clients));

/* ---------- reviews ---------- */
router.get('/reviews', (req, res) => {
  const list = db.data.reviews.filter(r => r.status === 'approved').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ id, name, company, rating, text, createdAt }) => ({ id, name, company, rating, text, createdAt }));
  res.json(list);
});
router.post('/reviews', limiter(5, 60), (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // honeypot: bots fill this hidden field
  const rating = Math.round(Number(b.rating)), name = str(b.name, 60), text = str(b.text, 800);
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'Please choose a rating from 1 to 5.' });
  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
  if (text.length < 10) return res.status(400).json({ error: 'Please write at least a short review (10+ characters).' });
  db.data.reviews.push({ id: db.id(), name, company: str(b.company, 80), rating, text, status: 'pending', createdAt: db.now() });
  db.save();
  res.status(201).json({ ok: true, message: 'Thank you! Your review will appear after we approve it.' });
});

/* ---------- inquiries (contact form) ---------- */
router.post('/inquiries', limiter(8, 60), (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true, id: 'INQ-OK' });
  const name = str(b.name, 80), email = str(b.email, 120), message = str(b.message, 3000);
  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
  if (!emailOk(email)) return res.status(400).json({ error: 'Please enter a valid email.' });
  if (message.length < 10) return res.status(400).json({ error: 'Please describe your project (10+ characters).' });
  const s = b.source || {};
  const inq = { id: db.code('INQ'), name, email, phone: str(b.phone, 40), location: str(b.location, 80), message, status: 'new', notes: '',
    source: { page: str(s.page, 200), referrer: str(s.referrer, 300), utm_source: str(s.utm_source, 80), utm_medium: str(s.utm_medium, 80), utm_campaign: str(s.utm_campaign, 120) },
    createdAt: db.now() };
  db.data.inquiries.push(inq); db.save();
  res.status(201).json({ ok: true, id: inq.id });
});

/* ---------- live chat (client side) ---------- */
const chatAuth = (req, res, next) => {
  const c = db.data.chats.find(x => x.id === req.params.id);
  if (!c || c.token !== req.headers['x-chat-token']) return res.status(404).json({ error: 'Chat not found.' });
  req.chat = c; next();
};
router.post('/chat/sessions', limiter(10, 60), (req, res) => {
  const b = req.body || {}, name = str(b.name, 60), email = str(b.email, 120);
  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
  if (email && !emailOk(email)) return res.status(400).json({ error: 'That email does not look right.' });
  const c = { id: db.id(), token: require('crypto').randomBytes(24).toString('hex'), name, email, status: 'open', createdAt: db.now(), lastAt: db.now(), unreadAdmin: 0, messages: [] };
  db.data.chats.push(c); db.save();
  res.status(201).json({ id: c.id, token: c.token });
});
router.get('/chat/sessions/:id/messages', chatAuth, (req, res) => {
  const c = req.chat, after = Number(req.query.after || 0);
  if (c.messages.some(m => m.from === 'admin' && !m.read)) { c.messages.forEach(m => { if (m.from === 'admin') m.read = true; }); db.save(); }
  res.json({ status: c.status, messages: c.messages.filter(m => m.n > after).map(({ n, from, text, at }) => ({ n, from, text, at })) });
});
router.post('/chat/sessions/:id/messages', limiter(40, 10), chatAuth, (req, res) => {
  const text = str(req.body && req.body.text, 1000), c = req.chat;
  if (!text) return res.status(400).json({ error: 'Message is empty.' });
  if (c.status === 'closed') return res.status(409).json({ error: 'This chat was closed. Please start a new one.' });
  const n = (c.messages[c.messages.length - 1]?.n || 0) + 1;
  c.messages.push({ n, from: 'client', text, at: db.now() }); c.lastAt = db.now(); c.unreadAdmin++;
  db.save();
  res.status(201).json({ ok: true, n });
});

module.exports = router;
