/* AdminAuth Controller: Session Verification, Realtime Badges, Mobile Menu */
(() => {
  async function initAuth() {
    const token = sessionStorage.getItem('sl_admin');
    if (!token && !location.pathname.endsWith('login.html')) {
      location.replace('login.html');
      return;
    }

    if (window.SL_SUPABASE) {
      const isAuthed = await window.SL_SUPABASE.checkAdminSession();
      if (!isAuthed && !location.pathname.endsWith('login.html')) {
        sessionStorage.removeItem('sl_admin');
        location.replace('login.html');
        return;
      }
    }
  }

  // Mobile menu hamburger toggle
  const menuBtn = document.getElementById('menu');
  const side = document.getElementById('side');
  if (menuBtn && side) {
    menuBtn.addEventListener('click', () => {
      side.classList.toggle('open');
    });
  }

  // Register service worker if supported
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(err => {
      console.warn('SW registration failed:', err);
    });
  }

  window.AdminAuth = { initAuth };
  initAuth();
})();
