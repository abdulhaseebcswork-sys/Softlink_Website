(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { TEAM, SERVICES, LABEL, SVC, OWNER, esc, asset, api, ph, normProject, projectCard, emptyMsg, FALLBACK_PROJECTS, FALLBACK_CLIENTS, initSliders, playVideos } = window.SL;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis;
let PROJECTS = [];

/* ----- render ----- */
$('#heroCard').innerHTML = `<div class="trio">${Object.keys(TEAM).map(id => `<figure>${ph(id)}<figcaption>${esc(TEAM[id].role)}</figcaption></figure>`).join('')}</div>
  <div class="chips hero-foot">${SERVICES.map(s => `<span class="chip">${s.title}</span>`).join('')}</div>`;

$('#teamGrid').innerHTML = Object.entries(TEAM).map(([id, t], i) => `<article class="card member" data-anim="${['left', 'up', 'right'][i]}"><div class="ph">${ph(id)}</div>
  <div class="mi"><h3>${esc(t.name)}</h3><p class="role">${esc(t.role)}</p><div class="chips">${t.svc.map(s => `<span class="chip g">${LABEL[s]}</span>`).join('')}</div>
  <button class="btn btn-o" data-open="${id}">View profile</button></div></article>`).join('');

$('#svcGrid').innerHTML = SERVICES.map((s, i) => `<article class="svc-card" data-anim="${['left', 'up', 'up', 'right'][i]}" data-d="${(i * .08).toFixed(2)}"><span class="ico"><i class="fa-solid ${s.icon}"></i></span><h3>${s.title}</h3><p>${s.text}</p>
  <div class="chips"><span class="chip">${esc(TEAM[s.owner].role)}</span></div>
  <button class="link" data-filter="${s.id}">View ${LABEL[s.id]} projects</button><button class="link" data-open="${s.owner}">Meet ${esc(TEAM[s.owner].name)}</button></article>`).join('');

$('#filters').innerHTML = [['all', 'All Projects'], ...Object.entries(LABEL)].map(([k, v]) => `<button data-f="${k}" class="${k === 'all' ? 'on' : ''}">${v}</button>`).join('');

/* Home page shows up to 3 featured projects per team member; the rest live on projects.html */
function homeProjects() {
  return ['dev', 'video', 'design'].flatMap(o => {
    const all = PROJECTS.filter(p => OWNER[p.cat] === o), feat = all.filter(p => p.featured);
    return (feat.length ? feat : all).slice(0, 3);
  });
}
function renderGrid() {
  const list = homeProjects();
  $('#grid').innerHTML = list.length ? list.map((p, i) => projectCard(p, i, true)).join('') : emptyMsg('Projects will appear here soon.');
  initSliders && initSliders($('#grid'));
  playVideos && playVideos($('#grid'));
  const on = $('#filters .on'); if (on && on.dataset.f !== 'all') setFilter(on.dataset.f, true);
}
function renderClients(list) {
  const has = list.length > 0;
  $('.clients').hidden = !has; $('#mq').hidden = !has; if (!has) return;
  const copies = Math.max(4, Math.ceil(10 / list.length));
  const group = hide => Array.from({ length: copies }, () => list).flat().map((c, i) => `<figure class="mq-i"><img src="${esc(asset(c.logo))}" alt="${hide || i >= list.length ? '' : esc(c.name)}" loading="lazy"></figure>`).join('');
  $('#mq').innerHTML = `<div class="mq-t"><div class="mq-g">${group(false)}</div><div class="mq-g" aria-hidden="true">${group(true)}</div></div>`;
}
const stars = n => '<span class="stars" aria-label="' + n + ' out of 5 stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>';
function renderReviews(list) {
  const box = $('#revList'); if (!box) return;
  if (!list.length) { box.innerHTML = emptyMsg('No reviews yet. Worked with us? Be the first to share your experience.'); $('#revSummary').hidden = true; return; }
  const avg = list.reduce((s, r) => s + r.rating, 0) / list.length;
  $('#revSummary').hidden = false; $('#revSummary').innerHTML = `<b>${avg.toFixed(1)}</b> ${stars(Math.round(avg))} <span>from ${list.length} review${list.length > 1 ? 's' : ''}</span>`;
  box.innerHTML = list.map(r => `<article class="rev">${stars(r.rating)}<p>${esc(r.text)}</p><div class="rev-by"><b>${esc(r.name)}</b>${r.company ? `<span>${esc(r.company)}</span>` : ''}</div></article>`).join('');
}
async function loadData() {
  const [p, c, r] = await Promise.all([api('/projects'), api('/clients'), api('/reviews')].map(x => x.catch(() => null)));
  PROJECTS = (p || FALLBACK_PROJECTS).map(normProject);
  renderGrid(); renderClients(c || FALLBACK_CLIENTS); renderReviews(r || []);
}

$('#tabs').innerHTML = Object.entries(TEAM).map(([id, t]) => `<button role="tab" data-tab="${id}">${esc(t.role)}</button>`).join('');
function showProfile(id) {
  const t = TEAM[id];
  $$('#tabs button').forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#panel').innerHTML = `<div class="ph">${ph(id)}</div><div><h3>${esc(t.name)}</h3><p class="role">${esc(t.role)}</p><p>${esc(t.bio)}</p>
    <h4>Services</h4><div class="chips">${t.svc.map(s => `<span class="chip g">${SVC[s].title}</span>`).join('')}</div>
    ${Object.entries(t.skills).map(([g, a]) => `<h4>${esc(g)}</h4><div class="chips">${a.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>`).join('')}
    <h4>Software</h4><div class="chips">${t.tools.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
    <h4>Experience</h4><ul>${t.exp.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <button class="btn btn-p" data-filter="${t.svc[0]}">See ${esc(t.name)}'s projects</button></div>`;
  if (window.gsap && !reduce && showProfile.done) { gsap.from('#panel .ph', { x: -80, opacity: 0, duration: .9, ease: 'expo.out', clearProps: 'all' }); gsap.from('#panel .ph + div', { x: 80, opacity: 0, duration: .9, ease: 'expo.out', clearProps: 'all' }); }
  showProfile.done = true;
}
showProfile('dev');

/* ----- interactions ----- */
const go = h => { const el = $(h); if (!el) return; lenis ? lenis.scrollTo(el, { offset: -70 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
function setFilter(f, quiet) {
  $$('#filters button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
  const cards = $$('.proj'); cards.forEach(c => c.hidden = !(f === 'all' || c.dataset.c === f));
  playVideos && playVideos($('#grid'));
  if (!quiet && window.gsap && !reduce) gsap.fromTo(cards.filter(c => !c.hidden), { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .6, stagger: .06, ease: 'expo.out', clearProps: 'all' });
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), f = e.target.closest('[data-filter]'), o = e.target.closest('[data-open]'), fb = e.target.closest('#filters button'), tb = e.target.closest('#tabs button');
  if (fb) return setFilter(fb.dataset.f);
  if (tb) return showProfile(tb.dataset.tab);
  if (f) { setFilter(f.dataset.filter); return go('#portfolio'); }
  if (o) { showProfile(o.dataset.open); return go('#profiles'); }
  if (a && a.getAttribute('href').length > 1) { e.preventDefault(); document.body.classList.remove('menu'); go(a.getAttribute('href')); }
});
const burger = $('#burger');
burger.addEventListener('click', () => { const on = document.body.classList.toggle('menu'); burger.setAttribute('aria-expanded', on); });
addEventListener('scroll', () => $('#hdr').classList.toggle('sc', scrollY > 20), { passive: true });
const spy = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));
if (matchMedia('(hover:hover)').matches && !reduce) $$('#nav a').forEach(a => { // magnetic nav
  a.addEventListener('mousemove', e => { const r = a.getBoundingClientRect(); a.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .4}px)`; });
  a.addEventListener('mouseleave', () => a.style.transform = ''); });
/* contact form -> backend (saved as an inquiry with an ID). If the backend is down, falls back to the original Google Form. */
const cform = $('#cform'), toast = $('#toast');
const flash = (el, msg, ok = true) => { el.textContent = msg; el.classList.toggle('bad', !ok); el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => el.hidden = true, 7000); };
cform.addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(cform), q = new URLSearchParams(location.search), btn = cform.querySelector('button[type=submit]');
  const body = { name: fd.get('entry.2005620554'), email: fd.get('entry.1045781291'), phone: fd.get('entry.1166974658'), location: fd.get('entry.1065046570'), message: fd.get('entry.839337160'), website: fd.get('website'),
    source: { page: location.pathname, referrer: document.referrer, utm_source: q.get('utm_source') || '', utm_medium: q.get('utm_medium') || '', utm_campaign: q.get('utm_campaign') || '' } };
  btn.disabled = true;
  try {
    const r = await api('/inquiries', { method: 'POST', body });
    cform.reset(); flash(toast, 'Message sent. We will reply soon. Your reference: ' + r.id);
  } catch (err) {
    if (err.status) flash(toast, err.message, false); // validation / rate limit message from the server
    else { cform.submit(); cform.reset(); flash(toast, 'Message sent. We will reply soon.'); } // server unreachable: old Google Form path
  } finally { btn.disabled = false; }
});

/* customer review form */
const rform = $('#rform');
if (rform) {
  let rating = 0; const btns = $$('#rstars button');
  const paint = n => btns.forEach(b => { const on = +b.dataset.v <= n; b.classList.toggle('on', on); b.setAttribute('aria-checked', +b.dataset.v === rating); });
  btns.forEach(b => { b.addEventListener('click', () => { rating = +b.dataset.v; paint(rating); }); b.addEventListener('mouseenter', () => paint(+b.dataset.v)); });
  $('#rstars').addEventListener('mouseleave', () => paint(rating));
  rform.addEventListener('submit', async e => {
    e.preventDefault(); const fd = new FormData(rform), msg = $('#rmsg'), btn = rform.querySelector('button[type=submit]');
    btn.disabled = true;
    try { const r = await api('/reviews', { method: 'POST', body: { name: fd.get('name'), company: fd.get('company'), text: fd.get('text'), website: fd.get('website'), rating } });
      rform.reset(); rating = 0; paint(0); flash(msg, r.message || 'Thank you for your review!'); }
    catch (err) { flash(msg, err.status ? err.message : 'Could not send your review right now. Please try again later.', false); }
    finally { btn.disabled = false; }
  });
}
$('#yr').textContent = new Date().getFullYear();

/* ----- GSAP / ScrollTrigger / Lenis (page works without them) ----- */
function motion() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && !reduce) { lenis = new Lenis({ lerp: .1 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const FX = { left: { x: -110 }, right: { x: 110 }, up: { y: 70 }, zoom: { scale: .8 } };
    $$('[data-anim]').forEach(el => { // left / right / up / zoom swipe-ins; hero ones wait for the logo intro
      const early = el.getBoundingClientRect().top < innerHeight * .9;
      gsap.from(el, { ...(FX[el.dataset.anim] || FX.up), opacity: 0, duration: 1.2, ease: 'expo.out', delay: (+el.dataset.d || 0) + (early ? 2.6 : 0), clearProps: 'all', scrollTrigger: { trigger: el, start: 'clamp(top 90%)', once: true } });
    });
  });
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    $$('[data-wm]').forEach(w => gsap.fromTo(w, { xPercent: 5 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: w.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1 } }));
    $$('[data-speed]').forEach(el => gsap.to(el, { y: () => -el.dataset.speed * 300, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 1 } }));
    gsap.fromTo('#heroCard', { rotation: -6 }, { rotation: 0, ease: 'none', scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: 1 } });
  });
}
const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
Promise.all([loadData().catch(() => {}), loaded]).then(() => { // wait for real data so cards animate in too
  motion();
  if (window.ScrollTrigger) { document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh()); setTimeout(() => ScrollTrigger.refresh(), 2500); }
});
})();
