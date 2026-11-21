/* Floating live-chat widget with Supabase Customer Authentication & Realtime */
(() => {
  if (!window.SL) return;
  const { esc } = window.SL;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  let currentCustomer = null;
  let activeSession = null;
  let open = false;
  let unread = 0;
  let closed = false;
  let unsubscribe = null;
  let currentAuthTab = 'login'; // 'login' | 'signup' | 'forgot'

  const time = iso => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Inject Chat FAB and Dialog container into DOM
  document.body.insertAdjacentHTML('beforeend', `
    <button class="chat-fab" id="chatFab" aria-label="Chat with Softlink" aria-expanded="false">
      <i class="fa-solid fa-comments"></i>
      <span class="dot" hidden></span>
    </button>
    <div class="chat-box" id="chatBox" role="dialog" aria-label="Chat with SOFTLINK">
      <div class="chat-h" id="chatHeader">
        <div style="flex:1;min-width:0">
          <b id="chatHeaderTitle">Chat with SOFTLINK</b>
          <span id="chatHeaderSubtitle">We typically reply in real time</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button id="chatLogoutBtn" class="chat-header-btn" title="Log out" aria-label="Log out" hidden>
            <i class="fa-solid fa-arrow-right-from-bracket"></i>
          </button>
          <button id="chatX" class="chat-header-btn" aria-label="Close chat">✕</button>
        </div>
      </div>
      <div id="chatBody" style="display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden"></div>
    </div>
  `);

  const fab = $('#chatFab');
  const box = $('#chatBox');
  const body = $('#chatBody');
  const dot = fab.querySelector('.dot');
  const logoutBtn = $('#chatLogoutBtn');
  const headerSubtitle = $('#chatHeaderSubtitle');

  function badge() {
    dot.hidden = !unread;
    dot.textContent = unread > 9 ? '9+' : unread;
  }

  // Check Supabase session
  async function refreshCustomerAuth() {
    const sb = window.SL_SUPABASE ? window.SL_SUPABASE.getSupabase() : null;
    if (!sb) return null;
    try {
      const { data: { session } } = await sb.auth.getSession();
      currentCustomer = session?.user || null;
      return currentCustomer;
    } catch (e) {
      currentCustomer = null;
      return null;
    }
  }

  // --- VIEW: Authentication (Login / Signup / Forgot) ---
  function showAuthScreen(tab = 'login', initialMsg = '', isSuccess = false) {
    stopRealtime();
    activeSession = null;
    logoutBtn.hidden = true;
    headerSubtitle.textContent = 'Sign in or register to chat with us';

    currentAuthTab = tab;

    let tabNav = '';
    if (tab !== 'forgot') {
      tabNav = `
        <div class="chat-auth-tabs" role="tablist">
          <button type="button" class="chat-auth-tab ${tab === 'login' ? 'active' : ''}" id="tabBtnLogin">Log In</button>
          <button type="button" class="chat-auth-tab ${tab === 'signup' ? 'active' : ''}" id="tabBtnSignup">Sign Up</button>
        </div>
      `;
    }

    let formContent = '';

    if (tab === 'login') {
      formContent = `
        <form class="chat-auth-form" id="chatLoginForm">
          <p class="chat-intro">Welcome back! Sign in to continue your private conversation with the Softlink team.</p>
          <div class="chat-field">
            <label>Email Address</label>
            <input name="email" type="email" autocomplete="email" required placeholder="you@example.com" autofocus>
          </div>
          <div class="chat-field">
            <label>Password</label>
            <div class="chat-pwd-wrap" style="position:relative;display:flex;align-items:center">
              <input name="password" type="password" autocomplete="current-password" required placeholder="Your password" style="width:100%;padding-right:38px">
              <button type="button" class="chat-pwd-toggle" aria-label="Toggle password visibility" style="position:absolute;right:10px;background:none;border:none;color:var(--mut);cursor:pointer;font-size:14px;padding:4px">👁️</button>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button type="button" class="chat-link-btn" id="linkForgot">Forgot Password?</button>
          </div>
          <div class="chat-err" id="authErr" ${initialMsg && !isSuccess ? '' : 'hidden'}>${esc(initialMsg)}</div>
          <div class="chat-msg-success" id="authSuccess" ${initialMsg && isSuccess ? '' : 'hidden'}>${esc(initialMsg)}</div>
          <button type="submit" class="chat-submit-btn" id="loginSubmitBtn">Log In & Open Chat</button>
        </form>
      `;
    } else if (tab === 'signup') {
      formContent = `
        <form class="chat-auth-form" id="chatSignupForm">
          <p class="chat-intro">Create your account to start a private conversation with our team.</p>
          <div class="chat-field">
            <label>Full Name</label>
            <input name="full_name" type="text" autocomplete="name" required placeholder="e.g. Alex Johnson" autofocus>
          </div>
          <div class="chat-field">
            <label>Email Address</label>
            <input name="email" type="email" autocomplete="email" required placeholder="you@example.com">
          </div>
          <div class="chat-field">
            <label>Password</label>
            <div class="chat-pwd-wrap" style="position:relative;display:flex;align-items:center">
              <input name="password" type="password" autocomplete="new-password" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding-right:38px">
              <button type="button" class="chat-pwd-toggle" aria-label="Toggle password visibility" style="position:absolute;right:10px;background:none;border:none;color:var(--mut);cursor:pointer;font-size:14px;padding:4px">👁️</button>
            </div>
          </div>
          <div class="chat-field">
            <label>Confirm Password</label>
            <div class="chat-pwd-wrap" style="position:relative;display:flex;align-items:center">
              <input name="confirm_password" type="password" autocomplete="new-password" required minlength="6" placeholder="Confirm your password" style="width:100%;padding-right:38px">
              <button type="button" class="chat-pwd-toggle" aria-label="Toggle password visibility" style="position:absolute;right:10px;background:none;border:none;color:var(--mut);cursor:pointer;font-size:14px;padding:4px">👁️</button>
            </div>
          </div>
          <div class="chat-err" id="authErr" ${initialMsg && !isSuccess ? '' : 'hidden'}>${esc(initialMsg)}</div>
          <button type="submit" class="chat-submit-btn" id="signupSubmitBtn">Create Account & Chat</button>
        </form>
      `;
    } else if (tab === 'forgot') {
      formContent = `
        <form class="chat-auth-form" id="chatForgotForm">
          <p class="chat-intro">Enter your registered email address and we'll send you a password reset link.</p>
          <div class="chat-field">
            <label>Registered Email</label>
            <input name="email" type="email" autocomplete="email" required placeholder="you@example.com" autofocus>
          </div>
          <div class="chat-err" id="authErr" ${initialMsg && !isSuccess ? '' : 'hidden'}>${esc(initialMsg)}</div>
          <div class="chat-msg-success" id="authSuccess" ${initialMsg && isSuccess ? '' : 'hidden'}>${esc(initialMsg)}</div>
          <button type="submit" class="chat-submit-btn" id="forgotSubmitBtn">Send Reset Link</button>
          <button type="button" class="chat-link-btn" id="linkBackLogin" style="margin:12px auto 0;display:block">← Back to Log In</button>
        </form>
      `;
    }

    body.innerHTML = `
      <div class="chat-auth-container">
        ${tabNav}
        ${formContent}
      </div>
    `;

    // Wire up password visibility toggles (Show/Hide Password)
    $$('.chat-pwd-toggle', body).forEach(btn => {
      btn.onclick = () => {
        const inp = btn.previousElementSibling;
        if (!inp) return;
        const isPwd = inp.type === 'password';
        inp.type = isPwd ? 'text' : 'password';
        btn.textContent = isPwd ? '🙈' : '👁️';
      };
    });

    // Tab buttons
    const btnL = $('#tabBtnLogin');
    const btnS = $('#tabBtnSignup');
    if (btnL) btnL.onclick = () => showAuthScreen('login');
    if (btnS) btnS.onclick = () => showAuthScreen('signup');

    // Forgot / Back links
    const linkF = $('#linkForgot');
    if (linkF) linkF.onclick = () => showAuthScreen('forgot');
    const linkB = $('#linkBackLogin');
    if (linkB) linkB.onclick = () => showAuthScreen('login');

    // Handle Login Form
    const loginForm = $('#chatLoginForm');
    if (loginForm) {
      loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const errEl = $('#authErr');
        const btn = $('#loginSubmitBtn');
        errEl.hidden = true;
        btn.disabled = true;
        btn.textContent = 'Logging in...';

        const fd = new FormData(loginForm);
        const email = (fd.get('email') || '').trim();
        const password = fd.get('password') || '';

        try {
          if (!window.SL_SUPABASE || !window.SL_SUPABASE.customerLogin) {
            throw new Error('Authentication service unavailable.');
          }
          await window.SL_SUPABASE.customerLogin({ email, password });
          await refreshCustomerAuth();
          await initChatThread();
        } catch (err) {
          errEl.textContent = err.message === 'Invalid login credentials' 
            ? 'Invalid email or password. Please try again.' 
            : (err.message || 'Login failed.');
          errEl.hidden = false;
          btn.disabled = false;
          btn.textContent = 'Log In & Open Chat';
        }
      };
    }

    // Handle Signup Form
    const signupForm = $('#chatSignupForm');
    if (signupForm) {
      signupForm.onsubmit = async (e) => {
        e.preventDefault();
        const errEl = $('#authErr');
        const btn = $('#signupSubmitBtn');
        errEl.hidden = true;

        const fd = new FormData(signupForm);
        const name = (fd.get('full_name') || '').trim();
        const email = (fd.get('email') || '').trim().toLowerCase();
        const password = fd.get('password') || '';
        const confirm = fd.get('confirm_password') || '';

        if (name.length < 2) {
          errEl.textContent = 'Please enter your full name (at least 2 characters).';
          errEl.hidden = false;
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          errEl.textContent = 'Please enter a valid email address.';
          errEl.hidden = false;
          return;
        }
        if (password.length < 6) {
          errEl.textContent = 'Password must be at least 6 characters.';
          errEl.hidden = false;
          return;
        }
        if (password !== confirm) {
          errEl.textContent = 'Passwords do not match.';
          errEl.hidden = false;
          return;
        }

        btn.disabled = true;
        btn.textContent = 'Creating account...';

        try {
          if (!window.SL_SUPABASE || !window.SL_SUPABASE.customerSignUp) {
            throw new Error('Registration service unavailable.');
          }
          await window.SL_SUPABASE.customerSignUp({ name, email, password });
          const user = await refreshCustomerAuth();
          if (user) {
            await initChatThread();
          } else {
            // Attempt instant login
            try {
              await window.SL_SUPABASE.customerLogin({ email, password });
              const u2 = await refreshCustomerAuth();
              if (u2) {
                await initChatThread();
                return;
              }
            } catch (le) {}
            showAuthScreen('login', 'Account created! Please log in to start chatting.', true);
          }
        } catch (err) {
          errEl.textContent = err.message || 'Registration failed.';
          errEl.hidden = false;
          btn.disabled = false;
          btn.textContent = 'Create Account & Chat';
        }
      };
    }

    // Handle Forgot Password Form
    const forgotForm = $('#chatForgotForm');
    if (forgotForm) {
      forgotForm.onsubmit = async (e) => {
        e.preventDefault();
        const errEl = $('#authErr');
        const succEl = $('#authSuccess');
        const btn = $('#forgotSubmitBtn');
        errEl.hidden = true;
        succEl.hidden = true;
        btn.disabled = true;
        btn.textContent = 'Sending link...';

        const fd = new FormData(forgotForm);
        const email = (fd.get('email') || '').trim().toLowerCase();

        try {
          if (!window.SL_SUPABASE || !window.SL_SUPABASE.customerResetPassword) {
            throw new Error('Password reset service unavailable.');
          }
          await window.SL_SUPABASE.customerResetPassword(email);
          succEl.textContent = 'Password reset link sent! Check your email inbox.';
          succEl.hidden = false;
          btn.textContent = 'Link Sent';
        } catch (err) {
          errEl.textContent = err.message || 'Could not send reset link.';
          errEl.hidden = false;
          btn.disabled = false;
          btn.textContent = 'Send Reset Link';
        }
      };
    }
  }

  // --- VIEW: Chat Thread ---
  async function initChatThread() {
    const user = currentCustomer;
    if (!user) {
      showAuthScreen();
      return;
    }

    logoutBtn.hidden = false;
    const name = user.user_metadata?.full_name || user.email.split('@')[0];
    headerSubtitle.textContent = `Logged in as ${name}`;

    try {
      if (window.SL_SUPABASE && window.SL_SUPABASE.getOrCreateCustomerSession) {
        activeSession = await window.SL_SUPABASE.getOrCreateCustomerSession(user);
      }
    } catch (e) {
      console.error('Session error:', e);
    }

    if (!activeSession) {
      showAuthScreen('login', 'Could not open session. Please try logging in again.');
      return;
    }

    closed = activeSession.status === 'closed';
    renderChatThread();
  }

  function renderChatThread() {
    body.innerHTML = `
      <div class="chat-m" id="cm" aria-live="polite">
        <div class="chat-note">
          <i class="fa-solid fa-lock" style="font-size:10px;margin-right:4px"></i> 
          Your private conversation with Softlink is securely saved.
        </div>
      </div>
      <form class="chat-f" id="cf">
        <input name="t" maxlength="1000" placeholder="Type a message..." autocomplete="off" aria-label="Message" required autofocus>
        <button type="submit" id="chatSendBtn"><i class="fa-solid fa-paper-plane"></i></button>
      </form>
    `;

    const form = $('#cf');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const inp = form.t;
        const text = inp.value.trim();
        if (!text || !activeSession) return;
        inp.value = '';

        // Optimistically display customer message
        const tempId = 'temp_' + Date.now();
        addMessage({
          id: tempId,
          from: 'client',
          text,
          at: new Date().toISOString(),
          status: 'sending'
        });

        try {
          if (window.SL_SUPABASE && window.SL_SUPABASE.sendChatMessage) {
            const sent = await window.SL_SUPABASE.sendChatMessage(activeSession.id, text, 'client');
            const tempEl = document.querySelector(`[data-mid="${tempId}"]`);
            if (tempEl && sent?.id) {
              tempEl.dataset.mid = sent.id;
              const statusEl = tempEl.querySelector('.msg-status');
              if (statusEl) statusEl.remove();
            }
          }
        } catch (err) {
          const tempEl = document.querySelector(`[data-mid="${tempId}"]`);
          if (tempEl) {
            const statusEl = tempEl.querySelector('.msg-status');
            if (statusEl) statusEl.innerHTML = '<span style="color:#ef4444">Failed to send</span>';
          }
        }
      };
    }

    loadHistory();
    startRealtime();
  }

  function addMessage(m) {
    const list = $('#cm');
    if (!list) return;
    if (m.id && list.querySelector(`[data-mid="${m.id}"]`)) return;

    const midAttr = m.id ? ` data-mid="${m.id}"` : '';
    const statusHtml = m.status === 'sending' ? '<small class="msg-status" style="opacity:0.7">Sending...</small>' : '';
    list.insertAdjacentHTML('beforeend', `
      <div class="cm ${m.from}"${midAttr}>
        ${esc(m.text)}
        <small>${time(m.at)}</small>
        ${statusHtml}
      </div>
    `);
    list.scrollTop = list.scrollHeight;
  }

  async function loadHistory() {
    if (!activeSession) return;
    try {
      if (window.SL_SUPABASE && window.SL_SUPABASE.getChatMessages) {
        const messages = await window.SL_SUPABASE.getChatMessages(activeSession.id);
        messages.forEach(m => addMessage(m));
      }
    } catch (err) {
      console.warn('Error loading chat history:', err);
    }
  }

  function startRealtime() {
    stopRealtime();
    if (!activeSession || !window.SL_SUPABASE || !window.SL_SUPABASE.subscribeChat) return;

    unsubscribe = window.SL_SUPABASE.subscribeChat(activeSession.id, (msg) => {
      if (open) {
        addMessage(msg);
      } else {
        if (msg.from === 'admin') {
          unread++;
          badge();
        }
      }
    }, (newStatus) => {
      if (newStatus === 'closed') {
        closed = true;
      }
    });
  }

  function stopRealtime() {
    if (unsubscribe) {
      try { unsubscribe(); } catch (e) {}
      unsubscribe = null;
    }
  }

  async function toggle(force) {
    open = force ?? !open;
    box.classList.toggle('open', open);
    fab.setAttribute('aria-expanded', open);

    if (open) {
      unread = 0;
      badge();
      const user = await refreshCustomerAuth();
      if (!user) {
        showAuthScreen();
      } else {
        await initChatThread();
      }
    }
  }

  fab.onclick = () => toggle();
  $('#chatX').onclick = () => toggle(false);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) toggle(false);
  });

  logoutBtn.onclick = async () => {
    if (window.SL_SUPABASE && window.SL_SUPABASE.customerLogout) {
      await window.SL_SUPABASE.customerLogout();
    }
    stopRealtime();
    currentCustomer = null;
    activeSession = null;
    showAuthScreen('login', 'You have been logged out.');
  };

  // Check auth in background so badge & notifications work if already logged in
  refreshCustomerAuth().then(user => {
    if (user && window.SL_SUPABASE && window.SL_SUPABASE.getOrCreateCustomerSession) {
      window.SL_SUPABASE.getOrCreateCustomerSession(user).then(s => {
        if (s) {
          activeSession = s;
          startRealtime();
        }
      }).catch(() => {});
    }
  });
})();
