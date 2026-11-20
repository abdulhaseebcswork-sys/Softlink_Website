const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { sign, requireAdmin, bcrypt } = require('../auth');
const { upload, urlOf, removeFile } = require('../upload');

const str = (v, n) => String(v ?? '').trim().slice(0, n);
const num = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; };
const bool = v => v === true || v === 'true' || v === 'on' || v === '1';
const CATS = ['mobile', 'web', 'video', 'design'];
const STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
const find = (list, id) => list.find(x => x.id === id);
const notFound = res => res.status(404).json({ error: 'Not found.' });

router.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many login attempts. Try again in 15 minutes.' } }), (req, res) => {
  const { username, password } = req.body || {}, a = db.data.admin;
  const ok = a && String(username || '').trim().toLowerCase() === a.username.toLowerCase() && bcrypt.compareSync(String(password || ''), a.hash);
  if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });
  res.json({ token: sign(), username: a.username });
});

router.use(requireAdmin);

router.post('/password', (req, res) => {
  const { current, next } = req.body || {};
  if (!bcrypt.compareSync(String(current || ''), db.data.admin.hash)) return res.status(400).json({ error: 'Current password is wrong.' });
  if (String(next || '').length < 10) return res.status(400).json({ error: 'New password must be at least 10 characters.' });
  db.data.admin.hash = bcrypt.hashSync(String(next), 12); db.save(); res.json({ ok: true });
});

/* ---------- projects (portfolio) ---------- */
const mediaFields = upload.fields([{ name: 'image', maxCount: 1 }, { name: 'video', maxCount: 1 }]);
function projectFromBody(b, p) {
  const cat = CATS.includes(b.cat) ? b.cat : p.cat || 'mobile';
  return { cat, title: str(b.title, 120) || p.title, desc: str(b.desc, 600), featured: bool(b.featured), sample: bool(b.sample),
    tags: String(b.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 8) };
}
router.get('/projects', (req, res) => res.json(db.data.projects.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))));
router.post('/projects', mediaFields, (req, res) => {
  if (!str(req.body.title, 120)) return res.status(400).json({ error: 'Title is required.' });
  const p = { id: db.id(), image: urlOf(req.files?.image?.[0]), video: urlOf(req.files?.video?.[0]), createdAt: db.now(), ...projectFromBody(req.body, {}) };
  db.data.projects.push(p); db.save(); res.status(201).json(p);
});
router.put('/projects/:id', mediaFields, (req, res) => {
  const p = find(db.data.projects, req.params.id); if (!p) return notFound(res);
  Object.assign(p, projectFromBody(req.body, p));
  if (req.files?.image?.[0]) { removeFile(p.image); p.image = urlOf(req.files.image[0]); } else if (bool(req.body.removeImage)) { removeFile(p.image); p.image = ''; }
  if (req.files?.video?.[0]) { removeFile(p.video); p.video = urlOf(req.files.video[0]); } else if (bool(req.body.removeVideo)) { removeFile(p.video); p.video = ''; }
  db.save(); res.json(p);
});
router.delete('/projects/:id', (req, res) => {
  const i = db.data.projects.findIndex(x => x.id === req.params.id); if (i < 0) return notFound(res);
  const [p] = db.data.projects.splice(i, 1); removeFile(p.image); removeFile(p.video); db.save(); res.json({ ok: true });
});

/* ---------- "we worked with these companies" logos ---------- */
router.get('/clients', (req, res) => res.json(db.data.clients));
router.post('/clients', upload.single('logo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose a logo image.' });
  const name = str(req.body.name, 80); if (!name) { removeFile(urlOf(req.file)); return res.status(400).json({ error: 'Company name is required.' }); }
  const c = { id: db.id(), name, logo: urlOf(req.file), createdAt: db.now() };
  db.data.clients.push(c); db.save(); res.status(201).json(c);
});
router.put('/clients/:id', upload.single('logo'), (req, res) => {
  const c = find(db.data.clients, req.params.id); if (!c) return notFound(res);
  if (str(req.body.name, 80)) c.name = str(req.body.name, 80);
  if (req.file) { removeFile(c.logo); c.logo = urlOf(req.file); }
  db.save(); res.json(c);
});
router.delete('/clients/:id', (req, res) => {
  const i = db.data.clients.findIndex(x => x.id === req.params.id); if (i < 0) return notFound(res);
  const [c] = db.data.clients.splice(i, 1); removeFile(c.logo); db.save(); res.json({ ok: true });
});

/* ---------- reviews ---------- */
router.get('/reviews', (req, res) => res.json(db.data.reviews.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
router.patch('/reviews/:id', (req, res) => {
  const r = find(db.data.reviews, req.params.id); if (!r) return notFound(res);
  if (['approved', 'pending', 'hidden'].includes(req.body.status)) r.status = req.body.status;
  db.save(); res.json(r);
});
router.delete('/reviews/:id', (req, res) => { db.data.reviews = db.data.reviews.filter(x => x.id !== req.params.id); db.save(); res.json({ ok: true }); });

/* ---------- inquiries ---------- */
router.get('/inquiries', (req, res) => res.json(db.data.inquiries.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
router.patch('/inquiries/:id', (req, res) => {
  const q = find(db.data.inquiries, req.params.id); if (!q) return notFound(res);
  if (['new', 'contacted', 'converted', 'closed'].includes(req.body.status)) q.status = req.body.status;
  if (req.body.notes !== undefined) q.notes = str(req.body.notes, 1000);
  db.save(); res.json(q);
});
router.delete('/inquiries/:id', (req, res) => { db.data.inquiries = db.data.inquiries.filter(x => x.id !== req.params.id); db.save(); res.json({ ok: true }); });
router.post('/inquiries/:id/convert', (req, res) => {
  const q = find(db.data.inquiries, req.params.id); if (!q) return notFound(res);
  const o = { id: db.id(), clientName: q.name, clientEmail: q.email, title: 'Project for ' + q.name, service: 'web', status: 'pending', total: 0, startDate: '', dueDate: '', notes: q.message, inquiryId: q.id, payments: [], createdAt: db.now() };
  db.data.orders.push(o); q.status = 'converted'; db.save(); res.status(201).json(o);
});

/* ---------- client projects / orders ---------- */
function orderFromBody(b, o) {
  return { clientName: str(b.clientName, 80) || o.clientName, clientEmail: str(b.clientEmail, 120), title: str(b.title, 140) || o.title,
    service: CATS.includes(b.service) ? b.service : o.service || 'web', status: STATUSES.includes(b.status) ? b.status : o.status || 'pending',
    total: num(b.total), startDate: str(b.startDate, 10), dueDate: str(b.dueDate, 10), notes: str(b.notes, 2000) };
}
router.get('/orders', (req, res) => res.json(db.data.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
router.post('/orders', (req, res) => {
  if (!str(req.body.clientName, 80) || !str(req.body.title, 140)) return res.status(400).json({ error: 'Client name and project title are required.' });
  const o = { id: db.id(), payments: [], createdAt: db.now(), ...orderFromBody(req.body, {}) };
  db.data.orders.push(o); db.save(); res.status(201).json(o);
});
router.put('/orders/:id', (req, res) => { const o = find(db.data.orders, req.params.id); if (!o) return notFound(res); Object.assign(o, orderFromBody(req.body, o)); db.save(); res.json(o); });
router.delete('/orders/:id', (req, res) => { db.data.orders = db.data.orders.filter(x => x.id !== req.params.id); db.save(); res.json({ ok: true }); });
router.post('/orders/:id/payments', (req, res) => {
  const o = find(db.data.orders, req.params.id); if (!o) return notFound(res);
  const amount = num(req.body.amount); if (!amount) return res.status(400).json({ error: 'Enter an amount greater than 0.' });
  o.payments.push({ id: db.id(), amount, date: str(req.body.date, 10) || db.now().slice(0, 10), note: str(req.body.note, 200) });
  db.save(); res.status(201).json(o);
});
router.delete('/orders/:id/payments/:pid', (req, res) => {
  const o = find(db.data.orders, req.params.id); if (!o) return notFound(res);
  o.payments = o.payments.filter(p => p.id !== req.params.pid); db.save(); res.json(o);
});

/* ---------- earnings ---------- */
const received = o => o.payments.reduce((s, p) => s + p.amount, 0);
router.get('/earnings', (req, res) => {
  const counted = db.data.orders.filter(o => ['confirmed', 'in_progress', 'completed'].includes(o.status));
  const value = counted.reduce((s, o) => s + o.total, 0);
  const allReceived = db.data.orders.reduce((s, o) => s + received(o), 0);
  const months = [], d = new Date();
  for (let i = 5; i >= 0; i--) { const m = new Date(d.getFullYear(), d.getMonth() - i, 1); months.push(m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0')); }
  const byMonth = Object.fromEntries(months.map(m => [m, 0]));
  db.data.orders.forEach(o => o.payments.forEach(p => { const k = (p.date || '').slice(0, 7); if (k in byMonth) byMonth[k] += p.amount; }));
  const byService = {};
  counted.forEach(o => { const s = byService[o.service] ||= { value: 0, received: 0, count: 0 }; s.value += o.total; s.received += received(o); s.count++; });
  res.json({ confirmedValue: value, received: allReceived, outstanding: Math.max(0, value - counted.reduce((s, o) => s + received(o), 0)),
    thisMonth: byMonth[months[5]], confirmedCount: counted.length, byMonth: months.map(m => ({ month: m, amount: byMonth[m] })), byService });
});

/* ---------- chats ---------- */
router.get('/chats', (req, res) => res.json(db.data.chats.slice().sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  .map(c => ({ id: c.id, name: c.name, email: c.email, status: c.status, lastAt: c.lastAt, unread: c.unreadAdmin, last: c.messages[c.messages.length - 1]?.text || '' }))));
router.get('/chats/:id', (req, res) => {
  const c = find(db.data.chats, req.params.id); if (!c) return notFound(res);
  if (c.unreadAdmin) { c.unreadAdmin = 0; db.save(); }
  res.json({ id: c.id, name: c.name, email: c.email, status: c.status, messages: c.messages });
});
router.post('/chats/:id/messages', (req, res) => {
  const c = find(db.data.chats, req.params.id); if (!c) return notFound(res);
  const text = str(req.body.text, 1000); if (!text) return res.status(400).json({ error: 'Message is empty.' });
  const n = (c.messages[c.messages.length - 1]?.n || 0) + 1;
  c.messages.push({ n, from: 'admin', text, at: db.now(), read: false }); c.lastAt = db.now(); db.save(); res.status(201).json({ ok: true });
});
router.patch('/chats/:id', (req, res) => { const c = find(db.data.chats, req.params.id); if (!c) return notFound(res); if (['open', 'closed'].includes(req.body.status)) c.status = req.body.status; db.save(); res.json({ ok: true }); });
router.delete('/chats/:id', (req, res) => { db.data.chats = db.data.chats.filter(x => x.id !== req.params.id); db.save(); res.json({ ok: true }); });

/* ---------- dashboard ---------- */
router.get('/summary', (req, res) => res.json({
  unreadChats: db.data.chats.filter(c => c.unreadAdmin > 0).length,
  newInquiries: db.data.inquiries.filter(q => q.status === 'new').length,
  pendingReviews: db.data.reviews.filter(r => r.status === 'pending').length,
  projects: db.data.projects.length, clients: db.data.clients.length,
  activeOrders: db.data.orders.filter(o => ['confirmed', 'in_progress'].includes(o.status)).length
}));

module.exports = router;
