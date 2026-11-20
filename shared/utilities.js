/* Shared UI & Formatting Helpers */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  
  const money = n => '$' + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
  
  const formatDate = iso => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
      return iso;
    }
  };

  const formatTime = iso => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso;
    }
  };

  const flash = (el, msg, ok = true) => {
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('bad', !ok);
    el.hidden = false;
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.hidden = true; }, 7000);
  };

  window.SL_UTILS = { esc, money, formatDate, formatTime, flash };
})();
