(() => {
const cfg = window.SL_CONFIG || {};
const API = (cfg.API || '').replace(/\/$/, '');

// Verify authentication
if (!sessionStorage.getItem('sl_admin')) {
  location.replace('login.html');
  return;
}

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
const asset = u => !u ? '' : /^https?:\/\//.test(u) ? u : u.startsWith('/uploads/') ? (API + u) : ('https://softlink.website/' + u.replace(/^\.\.\//, ''));
const date = iso => iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '';
const LABEL = { mobile: 'Mobile App', web: 'Website', video: 'Video Editing', design: 'Graphic Design' };
const OWNER = { mobile: 'Developer', web: 'Developer', video: 'Video Editor', design: 'Graphic Designer' };
const ST = { pending: 'Pending', confirmed: 'Confirmed', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled' };
const STCLS = { pending: 'warn', confirmed: '', in_progress: '', completed: 'ok', cancelled: 'bad' };
let poll = null;

async function logout() {
  if (window.SL_SUPABASE) {
    try { await window.SL_SUPABASE.adminLogout(); } catch (e) {}
  }
  sessionStorage.removeItem('sl_admin');
  location.replace('login.html');
}

/* Supabase Admin API adapter */
async function api(path, { method = 'GET', body, form } = {}) {
  const sb = window.SL_SUPABASE ? window.SL_SUPABASE.getSupabase() : null;

  if (sb) {
    try {
      const p = path.split('?')[0];

      // Summary
      if (p === '/summary') {
        return await window.SL_SUPABASE.adminSummary();
      }

      // Earnings
      if (p === '/earnings') {
        return await window.SL_SUPABASE.adminEarnings();
      }

      // Password update
      if (p === '/password' && method === 'POST') {
        const next = body?.next;
        if (!next || String(next).length < 10) throw new Error('New password must be at least 10 characters.');
        const { error } = await sb.auth.updateUser({ password: String(next) });
        if (error) throw error;
        return { ok: true };
      }

      // Portfolio Projects
      if (p === '/projects' && method === 'GET') {
        const { data, error } = await sb.from('projects').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(x => ({
          id: x.id,
          cat: x.cat,
          title: x.title,
          desc: x.description || '',
          tags: x.tags || [],
          image: x.image_path,
          video: x.video_path,
          featured: !!x.featured,
          sample: !!x.is_sample,
          createdAt: x.created_at
        }));
      }

      if (p === '/projects' && method === 'POST') {
        const fd = form;
        const title = (fd.get('title') || '').trim();
        if (!title) throw new Error('Title is required.');
        const cat = fd.get('cat') || 'mobile';
        const desc = (fd.get('desc') || '').trim().slice(0, 600);
        const tags = String(fd.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean);
        const featured = fd.get('featured') === 'on' || fd.get('featured') === 'true';
        const sample = fd.get('sample') === 'on' || fd.get('sample') === 'true';

        let image_path = '';
        let video_path = '';
        const imgFile = fd.get('image');
        if (imgFile && imgFile.size > 0) {
          image_path = await window.SL_SUPABASE.adminUpload(imgFile, 'project-media');
        }
        const vidFile = fd.get('video');
        if (vidFile && vidFile.size > 0) {
          video_path = await window.SL_SUPABASE.adminUpload(vidFile, 'project-media');
        }

        const { data, error } = await sb.from('projects').insert([{
          title, cat, description: desc, tags, featured, is_sample: sample, image_path, video_path
        }]).select().single();
        if (error) throw error;
        return data;
      }

      const pIdMatch = p.match(/^\/projects\/([^/]+)$/);
      if (pIdMatch && method === 'PUT') {
        const id = pIdMatch[1];
        const fd = form;
        const updates = {};
        if (fd.get('title')) updates.title = fd.get('title').trim();
        if (fd.get('cat')) updates.cat = fd.get('cat');
        if (fd.get('desc') !== null) updates.description = fd.get('desc').trim().slice(0, 600);
        if (fd.get('tags') !== null) updates.tags = String(fd.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean);
        updates.featured = fd.get('featured') === 'on' || fd.get('featured') === 'true';
        updates.is_sample = fd.get('sample') === 'on' || fd.get('sample') === 'true';

        // Check if removing current files
        const { data: curr } = await sb.from('projects').select('*').eq('id', id).single();
        if (fd.get('removeImage') === 'on' && curr?.image_path) {
          await window.SL_SUPABASE.adminDeleteStorageFile(curr.image_path, 'project-media');
          updates.image_path = '';
        }
        if (fd.get('removeVideo') === 'on' && curr?.video_path) {
          await window.SL_SUPABASE.adminDeleteStorageFile(curr.video_path, 'project-media');
          updates.video_path = '';
        }

        const imgFile = fd.get('image');
        if (imgFile && imgFile.size > 0) {
          if (curr?.image_path) await window.SL_SUPABASE.adminDeleteStorageFile(curr.image_path, 'project-media');
          updates.image_path = await window.SL_SUPABASE.adminUpload(imgFile, 'project-media');
        }
        const vidFile = fd.get('video');
        if (vidFile && vidFile.size > 0) {
          if (curr?.video_path) await window.SL_SUPABASE.adminDeleteStorageFile(curr.video_path, 'project-media');
          updates.video_path = await window.SL_SUPABASE.adminUpload(vidFile, 'project-media');
        }

        const { data, error } = await sb.from('projects').update(updates).eq('id', id).select().single();
        if (error) throw error;
        return data;
      }

      if (pIdMatch && method === 'DELETE') {
        const id = pIdMatch[1];
        const { data: curr } = await sb.from('projects').select('*').eq('id', id).single();
        if (curr?.image_path) await window.SL_SUPABASE.adminDeleteStorageFile(curr.image_path, 'project-media');
        if (curr?.video_path) await window.SL_SUPABASE.adminDeleteStorageFile(curr.video_path, 'project-media');
        const { error } = await sb.from('projects').delete().eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

      // Live Projects (External Live Preview Links)
      if (p === '/live-projects' && method === 'GET') {
        const { data, error } = await sb.from('live_projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(lp => ({
          id: lp.id,
          title: lp.title,
          url: lp.url,
          category: lp.category || 'Website',
          description: lp.description || '',
          createdAt: lp.created_at
        }));
      }

      if (p === '/live-projects' && method === 'POST') {
        const title = (body?.title || '').trim().slice(0, 120);
        let url = (body?.url || '').trim();
        if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
        if (!title) throw new Error('Project title is required.');
        if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url)) throw new Error('Please enter a valid live URL (e.g. https://example.com).');
        const category = (body?.category || 'Website').trim().slice(0, 60) || 'Website';
        const description = (body?.description || '').trim().slice(0, 400);
        const { data, error } = await sb.from('live_projects').insert([{ title, url, category, description }]).select().single();
        if (error) throw error;
        return data;
      }

      const lpIdMatch = p.match(/^\/live-projects\/([^/]+)$/);
      if (lpIdMatch && method === 'DELETE') {
        const id = lpIdMatch[1];
        const { error } = await sb.from('live_projects').delete().eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

      // Company Logos (Clients)
      if (p === '/clients' && method === 'GET') {
        const { data, error } = await sb.from('clients').select('*').order('created_at', { ascending: true });
        if (error) throw error;
        return (data || []).map(c => ({ id: c.id, name: c.name, logo: c.logo_path, createdAt: c.created_at }));
      }

      if (p === '/clients' && method === 'POST') {
        const fd = form;
        const name = (fd.get('name') || '').trim();
        if (!name) throw new Error('Company name is required.');
        const logoFile = fd.get('logo');
        if (!logoFile || logoFile.size === 0) throw new Error('Please choose a logo image.');
        const logo_path = await window.SL_SUPABASE.adminUpload(logoFile, 'client-logos');

        const { data, error } = await sb.from('clients').insert([{ name, logo_path }]).select().single();
        if (error) throw error;
        return data;
      }

      const cIdMatch = p.match(/^\/clients\/([^/]+)$/);
      if (cIdMatch && method === 'PUT') {
        const id = cIdMatch[1];
        const fd = form;
        const updates = {};
        if (fd.get('name')) updates.name = fd.get('name').trim();
        const logoFile = fd.get('logo');
        if (logoFile && logoFile.size > 0) {
          const { data: curr } = await sb.from('clients').select('logo_path').eq('id', id).single();
          if (curr?.logo_path) await window.SL_SUPABASE.adminDeleteStorageFile(curr.logo_path, 'client-logos');
          updates.logo_path = await window.SL_SUPABASE.adminUpload(logoFile, 'client-logos');
        }
        const { data, error } = await sb.from('clients').update(updates).eq('id', id).select().single();
        if (error) throw error;
        return data;
      }

      if (cIdMatch && method === 'DELETE') {
        const id = cIdMatch[1];
        const { data: curr } = await sb.from('clients').select('logo_path').eq('id', id).single();
        if (curr?.logo_path) await window.SL_SUPABASE.adminDeleteStorageFile(curr.logo_path, 'client-logos');
        const { error } = await sb.from('clients').delete().eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

      // Reviews
      if (p === '/reviews' && method === 'GET') {
        const { data, error } = await sb.from('reviews').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(r => ({
          id: r.id,
          name: r.name,
          company: r.company || '',
          rating: r.rating,
          text: r.body,
          status: r.status,
          createdAt: r.created_at
        }));
      }

      const rIdMatch = p.match(/^\/reviews\/([^/]+)$/);
      if (rIdMatch && method === 'PATCH') {
        const id = rIdMatch[1];
        const { data, error } = await sb.from('reviews').update({ status: body?.status }).eq('id', id).select().single();
        if (error) throw error;
        return data;
      }

      if (rIdMatch && method === 'DELETE') {
        const id = rIdMatch[1];
        const { error } = await sb.from('reviews').delete().eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

      // Inquiries
      if (p === '/inquiries' && method === 'GET') {
        const { data, error } = await sb.from('inquiries').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(q => ({
          id: q.ref || q.id,
          _rawId: q.id,
          name: q.name,
          email: q.email,
          phone: q.phone || '',
          location: q.location || '',
          message: q.message,
          status: q.status,
          notes: q.notes || '',
          source: q.source || {},
          createdAt: q.created_at
        }));
      }

      const qIdMatch = p.match(/^\/inquiries\/([^/]+)$/);
      const inquiryMatchCol = id => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? 'id' : 'ref');
      if (qIdMatch && method === 'PATCH') {
        const id = decodeURIComponent(qIdMatch[1]);
        const updates = {};
        if (body?.status) updates.status = body.status;
        if (body?.notes !== undefined) updates.notes = body.notes;
        const { data, error } = await sb.from('inquiries').update(updates).eq(inquiryMatchCol(id), id).select().single();
        if (error) throw error;
        return data;
      }

      if (qIdMatch && method === 'DELETE') {
        const id = decodeURIComponent(qIdMatch[1]);
        const { error } = await sb.from('inquiries').delete().eq(inquiryMatchCol(id), id);
        if (error) throw error;
        return { ok: true };
      }

      const qConvMatch = p.match(/^\/inquiries\/([^/]+)\/convert$/);
      if (qConvMatch && method === 'POST') {
        const id = decodeURIComponent(qConvMatch[1]);
        const { data: q } = await sb.from('inquiries').select('*').eq(inquiryMatchCol(id), id).single();
        if (!q) throw new Error('Inquiry not found');
        const { data: o, error } = await sb.from('orders').insert([{
          client_name: q.name,
          client_email: q.email,
          title: 'Project for ' + q.name,
          service: 'web',
          status: 'pending',
          total: 0,
          notes: q.message,
          inquiry_id: q.ref || q.id
        }]).select().single();
        if (error) throw error;
        await sb.from('inquiries').update({ status: 'converted' }).eq('id', q.id);
        return o;
      }

      // Orders (Client Projects)
      if (p === '/orders' && method === 'GET') {
        const { data, error } = await sb.from('orders').select('*, payments(*)').order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(o => ({
          id: o.id,
          clientName: o.client_name,
          clientEmail: o.client_email,
          title: o.title,
          service: o.service,
          status: o.status,
          total: Number(o.total || 0),
          startDate: o.start_date || '',
          dueDate: o.due_date || '',
          notes: o.notes || '',
          inquiryId: o.inquiry_id || '',
          payments: (o.payments || []).map(pm => ({ id: pm.id, amount: Number(pm.amount), date: pm.paid_on, note: pm.note || '' })),
          createdAt: o.created_at
        }));
      }

      if (p === '/orders' && method === 'POST') {
        const { data, error } = await sb.from('orders').insert([{
          client_name: body.clientName,
          client_email: body.clientEmail || '',
          title: body.title,
          service: body.service || 'web',
          status: body.status || 'pending',
          total: Number(body.total || 0),
          start_date: body.startDate || '',
          due_date: body.dueDate || '',
          notes: body.notes || ''
        }]).select().single();
        if (error) throw error;
        return { ...data, payments: [] };
      }

      const oIdMatch = p.match(/^\/orders\/([^/]+)$/);
      if (oIdMatch && method === 'PUT') {
        const id = oIdMatch[1];
        const { data, error } = await sb.from('orders').update({
          client_name: body.clientName,
          client_email: body.clientEmail || '',
          title: body.title,
          service: body.service,
          status: body.status,
          total: Number(body.total || 0),
          start_date: body.startDate || '',
          due_date: body.dueDate || '',
          notes: body.notes || ''
        }).eq('id', id).select().single();
        if (error) throw error;
        return data;
      }

      if (oIdMatch && method === 'DELETE') {
        const id = oIdMatch[1];
        const { error } = await sb.from('orders').delete().eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

      const payMatch = p.match(/^\/orders\/([^/]+)\/payments$/);
      if (payMatch && method === 'POST') {
        const orderId = payMatch[1];
        const amt = Number(body.amount);
        if (!amt || amt <= 0) throw new Error('Enter an amount greater than 0.');
        const { error } = await sb.from('payments').insert([{
          order_id: orderId,
          amount: amt,
          paid_on: body.date || new Date().toISOString().slice(0, 10),
          note: (body.note || '').slice(0, 200)
        }]);
        if (error) throw error;
        // Re-fetch order with payments
        const { data: updated } = await sb.from('orders').select('*, payments(*)').eq('id', orderId).single();
        return {
          ...updated,
          clientName: updated.client_name,
          clientEmail: updated.client_email,
          payments: (updated.payments || []).map(pm => ({ id: pm.id, amount: Number(pm.amount), date: pm.paid_on, note: pm.note || '' }))
        };
      }

      const payDelMatch = p.match(/^\/orders\/([^/]+)\/payments\/([^/]+)$/);
      if (payDelMatch && method === 'DELETE') {
        const [_, orderId, paymentId] = payDelMatch;
        await sb.from('payments').delete().eq('id', paymentId);
        const { data: updated } = await sb.from('orders').select('*, payments(*)').eq('id', orderId).single();
        return {
          ...updated,
          clientName: updated.client_name,
          clientEmail: updated.client_email,
          payments: (updated.payments || []).map(pm => ({ id: pm.id, amount: Number(pm.amount), date: pm.paid_on, note: pm.note || '' }))
        };
      }

      // Chats
      if (p === '/chats' && method === 'GET') {
        const { data, error } = await sb.from('chat_sessions').select('*, chat_messages(*)').order('last_message_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(c => {
          const msgs = c.chat_messages || [];
          msgs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
          const lastMsg = msgs[msgs.length - 1]?.body || '';
          return {
            id: c.id,
            name: c.name,
            email: c.email || '',
            status: c.status,
            lastAt: c.last_message_at,
            unread: c.unread_admin || 0,
            last: lastMsg
          };
        });
      }

      const chIdMatch = p.match(/^\/chats\/([^/]+)$/);
      if (chIdMatch && method === 'GET') {
        const id = chIdMatch[1];
        const { data: c, error } = await sb.from('chat_sessions').select('*, chat_messages(*)').eq('id', id).single();
        if (error) throw error;
        // Mark as read
        await sb.from('chat_sessions').update({ unread_admin: 0 }).eq('id', id);
        const msgs = (c.chat_messages || []).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        return {
          id: c.id,
          name: c.name,
          email: c.email || '',
          status: c.status,
          messages: msgs.map((m, idx) => ({ n: idx + 1, from: m.sender, text: m.body, at: m.created_at }))
        };
      }

      const chMsgMatch = p.match(/^\/chats\/([^/]+)\/messages$/);
      if (chMsgMatch && method === 'POST') {
        const id = chMsgMatch[1];
        const text = (body?.text || '').trim();
        if (!text) throw new Error('Message is empty.');
        const { error } = await sb.from('chat_messages').insert([{
          session_id: id,
          sender: 'admin',
          body: text
        }]);
        if (error) throw error;
        await sb.from('chat_sessions').update({ last_message_at: new Date().toISOString() }).eq('id', id);
        return { ok: true };
      }

      if (chIdMatch && method === 'PATCH') {
        const id = chIdMatch[1];
        const { error } = await sb.from('chat_sessions').update({ status: body?.status }).eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

      if (chIdMatch && method === 'DELETE') {
        const id = chIdMatch[1];
        const { error } = await sb.from('chat_sessions').delete().eq('id', id);
        if (error) throw error;
        return { ok: true };
      }

    } catch (e) {
      const msg = String(e?.message || e || 'Supabase request failed');
      if (/live_projects/i.test(msg) && /schema cache|does not exist|not find/i.test(msg)) {
        throw new Error('Table "live_projects" not found in Supabase. Run database/live-projects.sql in Supabase SQL Editor.');
      }
      throw new Error(msg);
    }
  }

  // Fallback to Express backend if configured
  if (API) {
    const h = { Authorization: 'Bearer ' + sessionStorage.getItem('sl_admin') };
    if (body) h['Content-Type'] = 'application/json';
    let r;
    try {
      r = await fetch(API + '/api/admin' + path, { method, headers: h, body: form || (body ? JSON.stringify(body) : undefined) });
    } catch (e) {
      throw new Error('Cannot reach the server.');
    }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { logout(); throw new Error('Session expired'); }
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  }

  throw new Error('Database service unavailable');
}

function flash(msg, bad) {
  const f = $('#flash');
  f.textContent = msg;
  f.classList.toggle('bad', !!bad);
  f.hidden = false;
  clearTimeout(f._t);
  f._t = setTimeout(() => f.hidden = true, 3500);
}

const run = async fn => {
  try {
    await fn();
  } catch (e) {
    flash(e.message, true);
  }
};

/* ---- modal ---- */
function modal(title, html, onSubmit) {
  $('#mt').textContent = title;
  const f = $('#mf');
  f.innerHTML = html;
  $('#modal').hidden = false;
  f.onsubmit = e => {
    e.preventDefault();
    const b = f.querySelector('button[type=submit]');
    if (b) b.disabled = true;
    run(async () => { await onSubmit(new FormData(f), f); }).finally(() => { if (b) b.disabled = false; });
  };
}
const closeModal = () => { $('#modal').hidden = true; };
$('#mx').onclick = closeModal;
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
const confirmDo = (msg, fn) => { if (confirm(msg)) run(fn); };

/* ---- tabs ---- */
const TABS = [
  ['dashboard', 'Dashboard'],
  ['chats', 'Chats'],
  ['inquiries', 'Inquiries'],
  ['projects', 'Portfolio Projects'],
  ['live-projects', 'Live Projects'],
  ['clients', 'Company Logos'],
  ['orders', 'Client Projects'],
  ['earnings', 'Earnings'],
  ['reviews', 'Reviews'],
  ['settings', 'Settings']
];
const VIEWS = {};
let current = 'dashboard';

function buildTabs() {
  $('#tabs').innerHTML = TABS.map(([k, v]) => `<button data-t="${k}" class="${k === current ? 'on' : ''}">${v}<span class="badge" data-b="${k}" hidden></span></button>`).join('');
}

async function go(t) {
  current = t;
  clearInterval(poll);
  poll = null;
  $('#side').classList.remove('open');
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $('#title').textContent = TABS.find(x => x[0] === t)[1];
  history.replaceState(null, '', '#' + t);
  $('#view').innerHTML = '<p class="muted">Loading...</p>';
  await run(() => VIEWS[t]());
}

async function badges() {
  try {
    const s = await api('/summary');
    const set = (k, n) => {
      const b = $(`[data-b="${k}"]`);
      if (b) { b.textContent = n; b.hidden = !n; }
    };
    set('chats', s.unreadChats);
    set('inquiries', s.newInquiries);
    set('reviews', s.pendingReviews);
    return s;
  } catch (e) {}
}

$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.t); });
$('#logout').onclick = logout;
$('#menu').onclick = () => $('#side').classList.toggle('open');

/* ---- dashboard ---- */
VIEWS.dashboard = async () => {
  const [s, e] = await Promise.all([badges(), api('/earnings')]);
  const st = (n, l, t) => `<button class="card stat" style="text-align:left;cursor:pointer" data-go="${t}"><b>${n}</b><span>${l}</span></button>`;
  $('#view').innerHTML = `<div class="grid4">${st(s?.unreadChats || 0, 'Chats waiting for reply', 'chats')}${st(s?.newInquiries || 0, 'New inquiries', 'inquiries')}${st(s?.pendingReviews || 0, 'Reviews to approve', 'reviews')}${st(s?.activeOrders || 0, 'Active client projects', 'orders')}</div>
  <div class="grid4">${st(money(e?.received || 0), 'Total received', 'earnings')}${st(money(e?.outstanding || 0), 'Outstanding balance', 'earnings')}${st(s?.projects || 0, 'Portfolio projects', 'projects')}${st(s?.clients || 0, 'Company logos', 'clients')}</div>`;
  $$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
};

/* ---- portfolio projects ---- */
let projectSearchQuery = '';
let projectActiveCategory = 'all';

VIEWS.projects = async () => {
  const list = await api('/projects');
  const feat = {};
  list.filter(p => p.featured).forEach(p => { const o = OWNER[p.cat]; feat[o] = (feat[o] || 0) + 1; });
  const info = ['Developer', 'Video Editor', 'Graphic Designer'].map(o => `${o}: <b>${feat[o] || 0}</b>/3 featured${(feat[o] || 0) > 3 ? ' (only the newest 3 show on the home page)' : ''}`).join(' &nbsp;·&nbsp; ');

  $('#view').innerHTML = `
    <div class="bar" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
      <div style="display:flex;gap:10px;align-items:center">
        <button class="btn p" id="add">+ Add project</button>
      </div>
      <div class="proj-search-container" style="position:relative;min-width:260px;max-width:380px;flex:1">
        <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mut);pointer-events:none;font-size:14px">🔍</span>
        <input type="text" id="projSearchInput" placeholder="Search projects by name..." value="${esc(projectSearchQuery)}"
          style="width:100%;padding:10px 36px 10px 36px;border-radius:99px;border:1.5px solid var(--line);background:#fff;color:var(--ink);font-size:14px;outline:none"
          autocomplete="off">
        <button id="projSearchClear" type="button" aria-label="Clear search"
          style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--mut);cursor:pointer;font-size:13px;padding:3px 7px;border-radius:50%;${projectSearchQuery ? '' : 'display:none'}">✕</button>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 16px;flex-wrap:wrap;gap:10px">
      <div style="display:flex;gap:6px;flex-wrap:wrap" id="projCatFilters">
        <button class="btn s ${projectActiveCategory === 'all' ? 'p' : ''}" data-cat="all">All (${list.length})</button>
        ${Object.entries(LABEL).map(([k, v]) => {
          const count = list.filter(p => p.cat === k).length;
          return `<button class="btn s ${projectActiveCategory === k ? 'p' : ''}" data-cat="${k}">${v} (${count})</button>`;
        }).join('')}
      </div>
      <p class="muted" style="margin:0;font-size:12px">${info}</p>
    </div>

    <div class="card tw">
      <table>
        <thead>
          <tr>
            <th></th>
            <th>Project</th>
            <th>Service</th>
            <th>Flags</th>
            <th></th>
          </tr>
        </thead>
        <tbody id="projTableBody"></tbody>
      </table>
    </div>
  `;

  function renderRows() {
    const q = projectSearchQuery.trim().toLowerCase();
    const filtered = list.filter(p => {
      const matchCat = projectActiveCategory === 'all' || p.cat === projectActiveCategory;
      const matchName = !q || (p.title && p.title.toLowerCase().includes(q));
      return matchCat && matchName;
    });

    const tb = $('#projTableBody');
    if (!tb) return;

    if (!filtered.length) {
      tb.innerHTML = `<tr><td colspan="5" class="empty" style="text-align:center;padding:36px 16px">${q ? 'No projects found.' : 'No projects yet.'}</td></tr>`;
      return;
    }

    tb.innerHTML = filtered.map(p => `
      <tr>
        <td>${p.video ? '<span class="chip">video</span>' : p.image ? `<img class="thumb" src="${esc(asset(p.image))}" alt="">` : '<div class="thumb"></div>'}</td>
        <td><b>${esc(p.title)}</b><div class="muted">${esc(p.desc || '').slice(0, 80)}</div></td>
        <td>${LABEL[p.cat]}<div class="muted">${OWNER[p.cat]}</div></td>
        <td>${p.featured ? '<span class="chip star">Featured</span> ' : ''}${p.sample ? '<span class="chip warn">Sample</span>' : ''}</td>
        <td class="act">
          <button class="btn s" data-e="${p.id}">Edit</button>
          <button class="btn s d" data-d="${p.id}">Delete</button>
        </td>
      </tr>
    `).join('');

    // Bind Edit and Delete handlers
    $$('[data-e]', tb).forEach(b => b.onclick = () => modal('Edit project', form(list.find(p => p.id === b.dataset.e)), save(b.dataset.e)));
    $$('[data-d]', tb).forEach(b => b.onclick = () => confirmDo('Delete this project permanently?', async () => { 
      await api('/projects/' + b.dataset.d, { method: 'DELETE' }); 
      flash('Deleted'); 
      VIEWS.projects(); 
    }));
  }

  renderRows();

  // Search input handler with debounce
  const sInput = $('#projSearchInput');
  const sClear = $('#projSearchClear');
  let searchTimer;

  if (sInput) {
    sInput.oninput = (e) => {
      clearTimeout(searchTimer);
      projectSearchQuery = e.target.value;
      if (sClear) sClear.style.display = projectSearchQuery ? 'block' : 'none';
      searchTimer = setTimeout(renderRows, 120);
    };
  }

  if (sClear) {
    sClear.onclick = () => {
      projectSearchQuery = '';
      if (sInput) {
        sInput.value = '';
        sInput.focus();
      }
      sClear.style.display = 'none';
      renderRows();
    };
  }

  // Category filter buttons
  $$('#projCatFilters button').forEach(b => {
    b.onclick = () => {
      projectActiveCategory = b.dataset.cat;
      $$('#projCatFilters button').forEach(btn => btn.classList.remove('p'));
      b.classList.add('p');
      renderRows();
    };
  });

  const form = p => `<label>Title<input name="title" required maxlength="120" value="${esc(p?.title)}"></label>
    <label>Service<select name="cat">${Object.entries(LABEL).map(([k, v]) => `<option value="${k}" ${p?.cat === k ? 'selected' : ''}>${v} (${OWNER[k]})</option>`).join('')}</select></label>
    <label>Description<textarea name="desc" rows="3" maxlength="600">${esc(p?.desc)}</textarea></label>
    <label>Tags (comma separated)<input name="tags" value="${esc((p?.tags || []).join(', '))}"></label>
    <div class="row2"><label>Image<input type="file" name="image" accept="image/*"></label><label>Video (optional)<input type="file" name="video" accept="video/mp4,video/webm"></label></div>
    ${p && (p.image || p.video) ? `<div class="row2">${p.image ? '<label class="chk"><input type="checkbox" name="removeImage"> Remove current image</label>' : '<span></span>'}${p.video ? '<label class="chk"><input type="checkbox" name="removeVideo"> Remove current video</label>' : ''}</div>` : ''}
    <label class="chk"><input type="checkbox" name="featured" ${p?.featured ? 'checked' : ''}> Featured (show on home page)</label>
    <label class="chk"><input type="checkbox" name="sample" ${p?.sample ? 'checked' : ''}> Mark as sample / demo work</label>
    <button class="btn p" type="submit">Save project</button>`;
  const save = id => async (fd) => { await api(id ? '/projects/' + id : '/projects', { method: id ? 'PUT' : 'POST', form: fd }); closeModal(); flash('Project saved'); VIEWS.projects(); };
  $('#add').onclick = () => modal('Add project', form(), save());
};

/* ---- live projects (clickable live preview links) ---- */
VIEWS['live-projects'] = async () => {
  const list = await api('/live-projects');
  $('#view').innerHTML = `<div class="bar"><p class="muted">${list.length} live project link(s) shown in the "Live Projects" section on the website.</p><button class="btn p" id="addLive">+ Add live project</button></div>
    <div class="card tbl"><table><thead><tr><th>Project</th><th>Category</th><th>Live Link</th><th>Added</th><th></th></tr></thead>
    <tbody>${list.map(lp => `<tr>
      <td><b>${esc(lp.title)}</b>${lp.description ? `<br><span class="muted">${esc(lp.description)}</span>` : ''}</td>
      <td><span class="chip">${esc(lp.category || 'Website')}</span></td>
      <td><a href="${esc(lp.url)}" target="_blank" rel="noopener noreferrer">${esc(lp.url)} ↗</a></td>
      <td class="muted">${date(lp.createdAt)}</td>
      <td class="act"><button class="btn s d" data-d="${lp.id}">Remove</button></td>
    </tr>`).join('') || '<tr><td colspan="5" class="empty">No live projects added yet. Click "+ Add live project" to add one.</td></tr>'}</tbody></table></div>`;

  $$('[data-d]').forEach(b => b.onclick = () => confirmDo('Remove this live project link from the website?', async () => {
    await api('/live-projects/' + b.dataset.d, { method: 'DELETE' });
    flash('Live project removed');
    VIEWS['live-projects']();
  }));

  $('#addLive').onclick = () => modal('Add live project', `
    <label>Project Title<input name="title" required maxlength="120" placeholder="e.g. Barcelona Taxi Transfer"></label>
    <label>Live Project URL<input name="url" type="url" required placeholder="https://example.com"></label>
    <label>Category<select name="category">
      <option value="Website">Website</option>
      <option value="Web App">Web App</option>
      <option value="Mobile App">Mobile App</option>
      <option value="E-Commerce">E-Commerce</option>
      <option value="Design">Design</option>
    </select></label>
    <label>Short Description (optional)<textarea name="description" rows="2" maxlength="400" placeholder="Brief summary shown on the live preview card..."></textarea></label>
    <button class="btn p" type="submit">Add live project</button>
  `, async fd => {
    await api('/live-projects', { method: 'POST', body: Object.fromEntries(fd) });
    closeModal();
    flash('Live project added');
    VIEWS['live-projects']();
  });
};

/* ---- company logos ("We worked with these companies") ---- */
VIEWS.clients = async () => {
  const list = await api('/clients');
  $('#view').innerHTML = `<div class="bar"><button class="btn p" id="add">+ Add company logo</button><span class="muted">These logos scroll under "We worked with these companies" on the home page.</span></div>
  <div class="card tw"><table><thead><tr><th>Logo</th><th>Company</th><th></th></tr></thead><tbody>${list.map(c => `<tr><td><img class="logo-t" src="${esc(asset(c.logo))}" alt=""></td><td><b>${esc(c.name)}</b></td>
  <td class="act"><button class="btn s" data-e="${c.id}">Edit</button><button class="btn s d" data-d="${c.id}">Remove</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">No logos yet.</td></tr>'}</tbody></table></div>`;
  const form = (c) => `<label>Company name<input name="name" required maxlength="80" value="${esc(c?.name)}"></label><label>Logo image ${c ? '(leave empty to keep current)' : ''}<input type="file" name="logo" accept="image/*" ${c ? '' : 'required'}></label><button class="btn p" type="submit">Save</button>`;
  const save = id => async fd => { await api(id ? '/clients/' + id : '/clients', { method: id ? 'PUT' : 'POST', form: fd }); closeModal(); flash('Saved'); VIEWS.clients(); };
  $('#add').onclick = () => modal('Add company logo', form(), save());
  $$('[data-e]').forEach(b => b.onclick = () => modal('Edit company', form(list.find(c => c.id === b.dataset.e)), save(b.dataset.e)));
  $$('[data-d]').forEach(b => b.onclick = () => confirmDo('Remove this logo from the website?', async () => { await api('/clients/' + b.dataset.d, { method: 'DELETE' }); flash('Removed'); VIEWS.clients(); }));
};

/* ---- client projects / orders ---- */
let orderFilter = 'all';
const paid = o => o.payments.reduce((s, p) => s + p.amount, 0);
VIEWS.orders = async () => {
  const all = await api('/orders'), list = all.filter(o => orderFilter === 'all' || o.status === orderFilter);
  const count = k => all.filter(o => k === 'all' || o.status === k).length;
  $('#view').innerHTML = `<div class="bar"><button class="btn p" id="add">+ Add client project</button><div class="pills">${['all', ...Object.keys(ST)].map(k => `<button data-f="${k}" class="${orderFilter === k ? 'on' : ''}">${k === 'all' ? 'All' : ST[k]} (${count(k)})</button>`).join('')}</div></div>
  <div class="card tw"><table><thead><tr><th>Project</th><th>Service</th><th>Status</th><th>Total</th><th>Received</th><th>Balance</th><th></th></tr></thead><tbody>${list.map(o => `<tr>
   <td><b>${esc(o.title)}</b><div class="muted">${esc(o.clientName)}${o.dueDate ? ' · due ' + esc(o.dueDate) : ''}</div></td><td>${LABEL[o.service]}</td><td><span class="chip ${STCLS[o.status]}">${ST[o.status]}</span></td>
   <td>${money(o.total)}</td><td>${money(paid(o))}</td><td>${money(Math.max(0, o.total - paid(o)))}</td>
   <td class="act"><button class="btn s" data-p="${o.id}">Payments</button><button class="btn s" data-e="${o.id}">Edit</button><button class="btn s d" data-d="${o.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Nothing here yet.</td></tr>'}</tbody></table></div>`;
  $$('[data-f]').forEach(b => b.onclick = () => { orderFilter = b.dataset.f; VIEWS.orders(); });
  const form = o => `<label>Project title<input name="title" required value="${esc(o?.title)}"></label>
   <div class="row2"><label>Client name<input name="clientName" required value="${esc(o?.clientName)}"></label><label>Client email<input name="clientEmail" type="email" value="${esc(o?.clientEmail)}"></label></div>
   <div class="row2"><label>Service<select name="service">${Object.entries(LABEL).map(([k, v]) => `<option value="${k}" ${o?.service === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
   <label>Status<select name="status">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${(o?.status || 'pending') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
   <div class="row2"><label>Total price ($)<input name="total" type="number" min="0" step="0.01" value="${o?.total || 0}"></label><label>Due date<input name="dueDate" type="date" value="${esc(o?.dueDate)}"></label></div>
   <label>Start date<input name="startDate" type="date" value="${esc(o?.startDate)}"></label><label>Notes<textarea name="notes" rows="3">${esc(o?.notes)}</textarea></label><button class="btn p" type="submit">Save</button>`;
  const save = id => async fd => { await api(id ? '/orders/' + id : '/orders', { method: id ? 'PUT' : 'POST', body: Object.fromEntries(fd) }); closeModal(); flash('Saved'); VIEWS.orders(); };
  $('#add').onclick = () => modal('Add client project', form(), save());
  $$('[data-e]').forEach(b => b.onclick = () => modal('Edit client project', form(all.find(o => o.id === b.dataset.e)), save(b.dataset.e)));
  $$('[data-d]').forEach(b => b.onclick = () => confirmDo('Delete this client project and its payments?', async () => { await api('/orders/' + b.dataset.d, { method: 'DELETE' }); flash('Deleted'); VIEWS.orders(); }));
  $$('[data-p]').forEach(b => b.onclick = () => payModal(all.find(o => o.id === b.dataset.p)));
};

function payModal(o) {
  const draw = o => { modal('Payments: ' + o.title, `<p class="muted" style="margin-bottom:10px">Total ${money(o.total)} · received ${money(paid(o))} · balance ${money(Math.max(0, o.total - paid(o)))}</p>
    ${o.payments.map(p => `<div class="bar" style="margin-bottom:6px"><span>${esc(p.date)}</span><b>${money(p.amount)}</b><span class="muted sp">${esc(p.note)}</span><button type="button" class="btn s d" data-x="${p.id}">Remove</button></div>`).join('') || '<p class="muted" style="margin-bottom:10px">No payments recorded yet.</p>'}
    <hr style="border:0;border-top:1px solid var(--lav);margin:12px 0"><div class="row2"><label>Amount ($)<input name="amount" type="number" min="0.01" step="0.01" required></label><label>Date<input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}"></label></div>
    <label>Note<input name="note" maxlength="200" placeholder="e.g. 50% advance"></label><button class="btn p" type="submit">Add payment</button>`,
    async fd => { const r = await api(`/orders/${o.id}/payments`, { method: 'POST', body: Object.fromEntries(fd) }); flash('Payment added'); draw(r); VIEWS.orders(); });
    $$('[data-x]', $('#mf')).forEach(b => b.onclick = () => run(async () => { const r = await api(`/orders/${o.id}/payments/${b.dataset.x}`, { method: 'DELETE' }); draw(r); VIEWS.orders(); }));
  };
  draw(o);
}

/* ---- earnings ---- */
VIEWS.earnings = async () => {
  const e = await api('/earnings'), max = Math.max(1, ...(e.byMonth || []).map(m => m.amount));
  $('#view').innerHTML = `<div class="grid4"><div class="card stat"><b>${money(e.confirmedValue)}</b><span>Confirmed project value (${e.confirmedCount})</span></div><div class="card stat"><b>${money(e.received)}</b><span>Total received</span></div>
  <div class="card stat"><b>${money(e.outstanding)}</b><span>Still to collect</span></div><div class="card stat"><b>${money(e.thisMonth)}</b><span>Received this month</span></div></div>
  <div class="card panel"><h3>Payments received, last 6 months</h3><div class="bars">${(e.byMonth || []).map(m => `<div><span>${m.amount ? money(m.amount) : ''}</span><i style="height:${Math.round(m.amount / max * 130)}px"></i>${m.month.slice(2)}</div>`).join('')}</div></div>
  <div class="card tw"><table><thead><tr><th>Service</th><th>Projects</th><th>Value</th><th>Received</th></tr></thead><tbody>${Object.entries(e.byService || {}).map(([k, v]) => `<tr><td>${LABEL[k]}</td><td>${v.count}</td><td>${money(v.value)}</td><td>${money(v.received)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Add client projects with status Confirmed or later to see earnings.</td></tr>'}</tbody></table></div>
  <p class="muted" style="margin-top:10px">"Confirmed value" counts projects with status Confirmed, In progress or Completed. Pending and Cancelled are excluded. Received money comes from the payments you record on each client project.</p>`;
};

/* ---- reviews ---- */
VIEWS.reviews = async () => {
  const list = await api('/reviews'), cls = { approved: 'ok', pending: 'warn', hidden: 'bad' };
  $('#view').innerHTML = `<div class="card tw"><table><thead><tr><th>Rating</th><th>Review</th><th>Status</th><th></th></tr></thead><tbody>${list.map(r => `<tr><td style="color:#F5A524;white-space:nowrap">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</td>
   <td style="max-width:420px"><b>${esc(r.name)}</b> <span class="muted">${esc(r.company)} · ${date(r.createdAt)}</span><div>${esc(r.text)}</div></td><td><span class="chip ${cls[r.status]}">${r.status}</span></td>
   <td class="act">${r.status !== 'approved' ? `<button class="btn s p" data-s="approved" data-i="${r.id}">Approve</button>` : `<button class="btn s" data-s="hidden" data-i="${r.id}">Hide</button>`}<button class="btn s d" data-d="${r.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">No reviews yet.</td></tr>'}</tbody></table></div>`;
  $$('[data-s]').forEach(b => b.onclick = () => run(async () => { await api('/reviews/' + b.dataset.i, { method: 'PATCH', body: { status: b.dataset.s } }); badges(); VIEWS.reviews(); }));
  $$('[data-d]').forEach(b => b.onclick = () => confirmDo('Delete this review?', async () => { await api('/reviews/' + b.dataset.d, { method: 'DELETE' }); badges(); VIEWS.reviews(); }));
};

/* ---- inquiries ---- */
VIEWS.inquiries = async () => {
  const list = await api('/inquiries'), cls = { new: 'warn', contacted: '', converted: 'ok', closed: '' };
  $('#view').innerHTML = `<div class="card tw"><table><thead><tr><th>ID / date</th><th>From</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>${list.map(q => `<tr><td><b>${esc(q.id)}</b><div class="muted">${date(q.createdAt)}</div></td>
   <td><b>${esc(q.name)}</b><div class="muted"><a href="mailto:${esc(q.email)}">${esc(q.email)}</a><br>${esc(q.phone)} ${esc(q.location)}</div></td><td style="max-width:360px">${esc(q.message).slice(0, 160)}${q.message.length > 160 ? '…' : ''}</td>
   <td><span class="chip ${cls[q.status]}">${q.status}</span></td><td class="act"><button class="btn s" data-v="${q.id}">Open</button><button class="btn s d" data-d="${q.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No inquiries yet.</td></tr>'}</tbody></table></div>`;
  $$('[data-v]').forEach(b => b.onclick = () => {
    const q = list.find(x => x.id === b.dataset.v), s = q.source || {};
    modal('Inquiry ' + q.id, `<p><b>${esc(q.name)}</b> · <a href="mailto:${esc(q.email)}">${esc(q.email)}</a> · ${esc(q.phone)} · ${esc(q.location)}</p><p style="white-space:pre-wrap;margin:12px 0;padding:12px;background:var(--lav);border-radius:12px">${esc(q.message)}</p>
     <p class="muted" style="margin-bottom:12px">Source: ${esc(s.utm_source || s.referrer || 'direct')} ${s.utm_campaign ? '· campaign ' + esc(s.utm_campaign) : ''} · page ${esc(s.page)}</p>
     <label>Status<select name="status">${['new', 'contacted', 'converted', 'closed'].map(x => `<option ${q.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Private notes<textarea name="notes" rows="3">${esc(q.notes)}</textarea></label>
     <div class="bar"><button class="btn p" type="submit">Save</button><button class="btn" type="button" id="conv">Convert to client project</button></div>`,
     async fd => { await api('/inquiries/' + q.id, { method: 'PATCH', body: Object.fromEntries(fd) }); closeModal(); badges(); VIEWS.inquiries(); });
    $('#conv').onclick = () => run(async () => { await api(`/inquiries/${q.id}/convert`, { method: 'POST' }); closeModal(); flash('Added to Client Projects'); go('orders'); });
  });
  $$('[data-d]').forEach(b => b.onclick = () => confirmDo('Delete this inquiry?', async () => { await api('/inquiries/' + b.dataset.d, { method: 'DELETE' }); badges(); VIEWS.inquiries(); }));
};

/* ---- chats ---- */
let activeChat = null;
let realtimeChatChannel = null;

VIEWS.chats = async () => {
  $('#view').innerHTML = `<div class="chat"><div class="card clist" id="cl"></div><div class="card cthread" id="ct"><div class="empty">Select a conversation</div></div></div>`;
  await drawList();
  if (activeChat) await openChat(activeChat, true);

  // Setup Realtime for admin chats if Supabase is active
  const sb = window.SL_SUPABASE ? window.SL_SUPABASE.getSupabase() : null;
  if (sb) {
    if (realtimeChatChannel) sb.removeChannel(realtimeChatChannel);
    realtimeChatChannel = sb.channel('admin_chats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_sessions' }, () => {
        drawList();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, payload => {
        drawList();
        if (activeChat && payload.new?.session_id === activeChat) {
          openChat(activeChat, true);
        }
      })
      .subscribe();
  } else {
    poll = setInterval(() => run(async () => { await drawList(); if (activeChat) await openChat(activeChat, true); }), 4000);
  }
};

let lastSig = '';
async function drawList() {
  const list = await api('/chats'), el = $('#cl'); if (!el) return;
  el.innerHTML = list.map(c => `
    <button class="ci ${c.id === activeChat ? 'on' : ''}" data-c="${c.id}" style="padding:12px 14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
        <b>${esc(c.name)}</b>
        ${c.unread ? `<span class="badge">${c.unread}</span>` : ''}
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:4px;word-break:break-all">${esc(c.email || 'No email')}</div>
      <span style="font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
        ${c.status === 'closed' ? '<span style="color:var(--bad)">[closed]</span> ' : ''}${esc(c.last || 'No messages yet')}
      </span>
    </button>
  `).join('') || '<div class="empty">No chats yet. Visitors can start one from the chat button on your website.</div>';
  $$('[data-c]', el).forEach(b => b.onclick = () => { activeChat = b.dataset.c; lastSig = ''; openChat(activeChat); });
  badges();
}

async function openChat(id, quiet) {
  const c = await api('/chats/' + id), ct = $('#ct'); if (!ct) return;
  const sig = c.id + c.status + c.messages.length; if (quiet && sig === lastSig) return; lastSig = sig;
  const keepInput = $('#cin') ? $('#cin').value : '';
  ct.innerHTML = `
    <div class="cth" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <div>
        <b style="font-size:1.1rem;display:block">${esc(c.name)}</b>
        <span class="muted sp" style="font-size:13px">${esc(c.email || 'No email')}</span>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn s" id="cc">${c.status === 'open' ? 'Close chat' : 'Reopen'}</button>
        <button class="btn s d" id="cd">Delete</button>
      </div>
    </div>
    <div class="cmsgs" id="cmm">${c.messages.map(m => `<div class="bub ${m.from}">${esc(m.text)}<small>${date(m.at)}</small></div>`).join('')}</div>
    <form class="cform" id="cfm">
      <input id="cin" placeholder="Type your reply..." maxlength="1000" autocomplete="off" autofocus>
      <button class="btn p" type="submit">Send Reply</button>
    </form>
  `;
  $('#cin').value = keepInput; const m = $('#cmm'); m.scrollTop = m.scrollHeight;
  $('#cfm').onsubmit = e => { e.preventDefault(); const t = $('#cin').value.trim(); if (!t) return; run(async () => { await api(`/chats/${id}/messages`, { method: 'POST', body: { text: t } }); $('#cin').value = ''; lastSig = ''; await openChat(id); drawList(); }); };
  $('#cc').onclick = () => run(async () => { await api('/chats/' + id, { method: 'PATCH', body: { status: c.status === 'open' ? 'closed' : 'open' } }); lastSig = ''; openChat(id); drawList(); });
  $('#cd').onclick = () => confirmDo('Delete this conversation?', async () => { await api('/chats/' + id, { method: 'DELETE' }); activeChat = null; VIEWS.chats(); });
}

/* ---- settings ---- */
VIEWS.settings = async () => {
  $('#view').innerHTML = `<form class="card panel" id="pw" style="max-width:440px"><h3>Change admin password</h3><label>Current password<input type="password" name="current" required autocomplete="current-password"></label>
   <label>New password (10+ characters)<input type="password" name="next" required minlength="10" autocomplete="new-password"></label><button class="btn p" type="submit">Update password</button></form>`;
  $('#pw').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); run(async () => { await api('/password', { method: 'POST', body: Object.fromEntries(fd) }); e.target.reset(); flash('Password updated'); }); };
};

buildTabs();
badges();
setInterval(badges, 20000);
const first = location.hash.slice(1);
go(TABS.some(t => t[0] === first) ? first : 'dashboard');
})();
