/* Floating live-chat widget: visitors chat directly with the team (Supabase + Realtime). */
(() => {
if (!window.SL) return;
const { api, esc } = window.SL, KEY = 'sl_chat', $ = (s, r = document) => r.querySelector(s);
let sess = null, last = 0, open = false, unread = 0, closed = false, unsubscribe = null;
try { sess = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}

document.body.insertAdjacentHTML('beforeend', `
<button class="chat-fab" id="chatFab" aria-label="Chat with us" aria-expanded="false"><i class="fa-solid fa-comments"></i><span class="dot" hidden></span></button>
<div class="chat-box" id="chatBox" role="dialog" aria-label="Chat with SOFTLINK">
  <div class="chat-h"><div><b>Chat with SOFTLINK</b><span>Send a message and we will reply here</span></div><button id="chatX" aria-label="Close chat">✕</button></div>
  <div id="chatBody" style="display:flex;flex-direction:column;flex:1;min-height:0"></div>
</div>`);
const fab = $('#chatFab'), box = $('#chatBox'), body = $('#chatBody'), dot = fab.querySelector('.dot');
const time = iso => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function showStart(err) {
  stopRealtime();
  body.innerHTML = `<form class="chat-start" id="cs"><p>Hi! Tell us who you are and ask anything about apps, websites, video or design.</p>
    <label>Name<input name="name" required maxlength="60" placeholder="Your name"></label>
    <label>Email (optional)<input name="email" type="email" maxlength="120" placeholder="you@example.com"></label>
    <div class="err">${esc(err || '')}</div><button type="submit">Start chat</button></form>`;
  $('#cs').addEventListener('submit', async e => {
    e.preventDefault(); const fd = new FormData(e.target);
    try {
      sess = await api('/chat/sessions', { method: 'POST', body: { name: fd.get('name'), email: fd.get('email') } });
      localStorage.setItem(KEY, JSON.stringify(sess)); last = 0; closed = false; showThread();
    } catch (er) {
      showStart(er.message || 'Chat is unavailable right now. Please use the contact form below.');
    }
  });
}

function showThread() {
  body.innerHTML = `<div class="chat-m" id="cm" aria-live="polite"><div class="chat-note">Thanks for reaching out. Write your message below.</div></div>
    <form class="chat-f" id="cf"><input name="t" maxlength="1000" placeholder="Type a message..." autocomplete="off" aria-label="Message"><button type="submit">Send</button></form>`;
  
  $('#cf').addEventListener('submit', async e => {
    e.preventDefault(); const inp = e.target.t, text = inp.value.trim(); if (!text) return; inp.value = '';
    try {
      if (window.SL_SUPABASE && window.SL_SUPABASE.sendChatMessage) {
        await window.SL_SUPABASE.sendChatMessage(sess.id, text, 'client');
      } else {
        await api(`/chat/sessions/${sess.id}/messages`, { method: 'POST', body: { text }, headers: { 'x-chat-token': sess.token } });
      }
    } catch (er) {
      if (er.status === 409 || er.message?.includes('closed')) {
        closed = true; showClosed();
      } else {
        inp.value = text;
        add({ from: 'admin', text: 'Could not send. ' + (er.message || ''), at: new Date().toISOString() }, true);
      }
    }
  });

  loadHistory();
  startRealtime();
}

function showClosed() {
  stopRealtime();
  $('#cf') && ($('#cf').outerHTML = '<div class="chat-f"><button id="cnew" style="height:42px;flex:1">This chat was closed. Start a new one</button></div>');
  const b = $('#cnew');
  if (b) b.onclick = () => { localStorage.removeItem(KEY); sess = null; showStart(); };
}

function add(m, local) {
  const list = $('#cm'); if (!list) return;
  // Prevent duplicate rendering
  if (m.id && list.querySelector(`[data-mid="${m.id}"]`)) return;
  const midAttr = m.id ? ` data-mid="${m.id}"` : '';
  list.insertAdjacentHTML('beforeend', `<div class="cm ${m.from}"${midAttr}>${esc(m.text)}<small>${local ? '' : time(m.at)}</small></div>`);
  list.scrollTop = list.scrollHeight;
}

async function loadHistory() {
  if (!sess) return;
  try {
    let res;
    if (window.SL_SUPABASE && window.SL_SUPABASE.getChatMessages) {
      const sessData = await window.SL_SUPABASE.getChatSession(sess.id);
      const messages = await window.SL_SUPABASE.getChatMessages(sess.id);
      res = { status: sessData?.status || 'open', messages };
    } else {
      res = await api(`/chat/sessions/${sess.id}/messages?after=0`, { headers: { 'x-chat-token': sess.token } });
    }

    if (res.status === 'closed') { closed = true; showClosed(); return; }
    res.messages.forEach(m => add(m));
  } catch (err) {
    if (err.status === 404) { localStorage.removeItem(KEY); sess = null; if (open) showStart(); }
  }
}

function startRealtime() {
  stopRealtime();
  if (window.SL_SUPABASE && window.SL_SUPABASE.subscribeChat && sess) {
    unsubscribe = window.SL_SUPABASE.subscribeChat(sess.id, msg => {
      if (open) {
        add(msg);
      } else {
        if (msg.from === 'admin') {
          unread++;
          badge();
        }
      }
    }, newStatus => {
      if (newStatus === 'closed') {
        closed = true;
        if (open) showClosed();
      }
    });
  }
}

function stopRealtime() {
  if (unsubscribe) {
    try { unsubscribe(); } catch (e) {}
    unsubscribe = null;
  }
}

function badge() { dot.hidden = !unread; dot.textContent = unread; }

function toggle(force) {
  open = force ?? !open; box.classList.toggle('open', open); fab.setAttribute('aria-expanded', open);
  if (open) {
    unread = 0; badge();
    if (!sess) showStart(); else { showThread(); }
  } else if (sess && !closed) {
    startRealtime();
  }
}

fab.addEventListener('click', () => toggle());
$('#chatX').addEventListener('click', () => toggle(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) toggle(false); });

if (sess) {
  startRealtime();
}
})();
