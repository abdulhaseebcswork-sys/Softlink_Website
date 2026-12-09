(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const {
  TEAM, SERVICES, LABEL, SVC, OWNER,
  PROCESS_STEPS, FAQ_ITEMS,
  esc, asset, imgTag, api, ph, normProject, projectCard, liveProjectCard, emptyMsg,
  FALLBACK_PROJECTS, FALLBACK_CLIENTS,
  initSliders, initVideoPlayers, bindLeadForm
} = window.SL;

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis;
let PROJECTS = FALLBACK_PROJECTS.map(normProject);
let currentFilter = 'all';
let currentLayout = 'grid'; // 'grid' | 'case'

/* ----- Hero Trio Card ----- */
const heroCard = $('#heroCard');
if (heroCard) {
  heroCard.innerHTML = `<div class="trio">${Object.keys(TEAM).map(id => `<figure>${ph(id, '', 260, 340)}<figcaption>${esc(TEAM[id].role)}</figcaption></figure>`).join('')}</div>
    <div class="chips hero-foot">${SERVICES.map(s => `<span class="chip">${esc(s.title)}</span>`).join('')}</div>`;
}

/* ----- Team Grid ----- */
const teamGrid = $('#teamGrid');
if (teamGrid) {
  teamGrid.innerHTML = Object.entries(TEAM).map(([id, t], i) => `<article class="card member" data-anim="${['left', 'up', 'right'][i]}"><div class="ph">${ph(id, '', 400, 500)}</div>
    <div class="mi"><h3>${esc(t.name)}</h3><p class="role">${esc(t.role)}</p><div class="chips">${t.svc.map(s => `<span class="chip g">${LABEL[s]}</span>`).join('')}</div>
    <button class="btn btn-o" type="button" data-open="${id}">View profile</button></div></article>`).join('');
}

/* ----- Services Grid (Equal weight + benefit + specialist + Get a quote) ----- */
const svcGrid = $('#svcGrid');
if (svcGrid) {
  svcGrid.innerHTML = SERVICES.map((s, i) => `<article class="svc-card" data-anim="${['left', 'up', 'up', 'right'][i]}" data-d="${(i * .06).toFixed(2)}">
    <span class="ico"><i class="fa-solid ${s.icon}"></i></span>
    <h3>${esc(s.title)}</h3>
    <p class="svc-benefit">${esc(s.benefit)}</p>
    <p class="svc-desc">${esc(s.text)}</p>
    <div class="svc-meta"><span class="chip">${esc(TEAM[s.owner].name)} &bull; ${esc(TEAM[s.owner].role)}</span></div>
    <div class="svc-actions">
      <a class="btn btn-p btn-sm" href="#contact" data-quote-service="${esc(s.selectValue)}">Get a quote <i class="fa-solid fa-arrow-right"></i></a>
      <button class="link" type="button" data-filter="${s.id}">View ${LABEL[s.id]} projects</button>
    </div>
  </article>`).join('');
}

/* ----- How We Work (4 steps) ----- */
const processGrid = $('#processGrid');
if (processGrid && PROCESS_STEPS) {
  processGrid.innerHTML = PROCESS_STEPS.map((st, i) => `<article class="card step-card" data-anim="up" data-d="${(i * .06).toFixed(2)}">
    <div class="step-top"><span class="step-num">${esc(st.num)}</span><span class="step-ico"><i class="fa-solid ${st.icon}"></i></span></div>
    <h3>${esc(st.title)}</h3>
    <p>${esc(st.desc)}</p>
  </article>`).join('');
}

/* ----- FAQ Accordion (8 questions) ----- */
const faqList = $('#faqList');
if (faqList && FAQ_ITEMS) {
  faqList.innerHTML = FAQ_ITEMS.map((item, idx) => `<article class="card faq-item">
    <h3 class="faq-h">
      <button type="button" class="faq-q" aria-expanded="false" aria-controls="faq-a-${idx}" id="faq-q-${idx}">
        <span>${esc(item.q)}</span>
        <i class="fa-solid fa-plus" aria-hidden="true"></i>
      </button>
    </h3>
    <div class="faq-a" id="faq-a-${idx}" role="region" aria-labelledby="faq-q-${idx}" hidden>
      <p>${esc(item.a)}</p>
    </div>
  </article>`).join('');

  faqList.addEventListener('click', (e) => {
    const btn = e.target.closest('.faq-q');
    if (!btn) return;
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', String(!expanded));
    if (panel) panel.hidden = expanded;
  });
}

/* ----- Portfolio Filters + Grid / Case Study Layout ----- */
const filtersEl = $('#filters');
if (filtersEl) {
  filtersEl.innerHTML = [['all', 'All Projects'], ...Object.entries(LABEL)].map(([k, v]) => `<button type="button" data-f="${k}" class="${k === 'all' ? 'on' : ''}">${v}</button>`).join('');
}

const layoutToggle = $('#layoutToggle');
if (layoutToggle) {
  layoutToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-layout]');
    if (!btn) return;
    currentLayout = btn.dataset.layout;
    $$('#layoutToggle button').forEach(b => {
      const on = b.dataset.layout === currentLayout;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderGrid();
  });
}

function homeProjects() {
  return ['dev', 'video', 'design'].flatMap(o => {
    const all = PROJECTS.filter(p => OWNER[p.cat] === o), feat = all.filter(p => p.featured);
    return (feat.length ? feat : all).slice(0, 3);
  });
}

function renderGrid() {
  const grid = $('#grid');
  if (!grid) return;
  const list = homeProjects().filter(p => currentFilter === 'all' || p.cat === currentFilter);
  grid.classList.toggle('grid-case', currentLayout === 'case');
  grid.innerHTML = list.length
    ? list.map((p, i) => projectCard(p, i, false, currentLayout)).join('')
    : emptyMsg('No projects in this category yet.');
  initSliders(grid);
  initVideoPlayers(grid);
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}

function setFilter(f) {
  currentFilter = LABEL[f] ? f : 'all';
  $$('#filters button').forEach(b => b.classList.toggle('on', b.dataset.f === currentFilter));
  renderGrid();
}

/* ----- Clients Marquee (hide automatically if no working logos) ----- */
function renderClients(list) {
  const wrap = $('.clients'), mq = $('#mq');
  if (!wrap || !mq) return;
  const valid = (list || []).filter(c => c && c.logo);
  if (!valid.length) {
    wrap.hidden = true;
    mq.hidden = true;
    return;
  }

  let settled = 0;
  let loadedCount = 0;
  const checkAll = () => {
    if (settled >= valid.length && loadedCount === 0) {
      wrap.hidden = true;
      mq.hidden = true;
    }
  };
  valid.forEach(c => {
    const testImg = new Image();
    testImg.onload = () => { settled++; loadedCount++; checkAll(); };
    testImg.onerror = () => { settled++; checkAll(); };
    testImg.src = asset(c.logo);
  });

  wrap.hidden = false;
  mq.hidden = false;
  const copies = Math.max(4, Math.ceil(10 / valid.length));
  const group = hide => Array.from({ length: copies }, () => valid).flat().map((c, i) => {
    const altText = hide || i >= valid.length ? '' : c.name;
    return `<figure class="mq-i">${imgTag(asset(c.logo), altText, 'width="180" height="80" loading="lazy"')}</figure>`;
  }).join('');
  mq.innerHTML = `<div class="mq-t"><div class="mq-g">${group(false)}</div><div class="mq-g" aria-hidden="true">${group(true)}</div></div>`;
}

/* ----- Approved Reviews Only (hide #reviews if empty) ----- */
const stars = n => '<span class="stars" aria-label="' + n + ' out of 5 stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>';
function renderReviews(list) {
  const sec = $('#reviews'), box = $('#revList'), sum = $('#revSummary');
  if (!sec || !box) return;
  if (!list || !list.length) {
    sec.hidden = true;
    $$('#nav a[href="#reviews"]').forEach(a => a.hidden = true);
    return;
  }
  sec.hidden = false;
  $$('#nav a[href="#reviews"]').forEach(a => a.hidden = false);
  const avg = list.reduce((s, r) => s + r.rating, 0) / list.length;
  if (sum) {
    sum.hidden = false;
    sum.innerHTML = `<b>${avg.toFixed(1)}</b> ${stars(Math.round(avg))} <span>from ${list.length} verified client review${list.length > 1 ? 's' : ''}</span>`;
  }
  box.innerHTML = list.map(r => `<article class="rev">${stars(r.rating)}<p>${esc(r.text)}</p><div class="rev-by"><b>${esc(r.name)}</b>${r.company ? `<span>${esc(r.company)}</span>` : ''}</div></article>`).join('');
}

function renderLiveProjects(list) {
  const grid = $('#liveGrid');
  if (!grid) return;
  const items = (list || []).map((p, i) => liveProjectCard(p, i)).filter(Boolean);
  grid.innerHTML = items.length ? items.join('') : emptyMsg('Live project previews will appear here soon.');
}

async function loadData() {
  renderGrid();
  const [p, c, r, lp] = await Promise.all([api('/projects'), api('/clients'), api('/reviews'), api('/live-projects')].map(x => x.catch(() => null)));
  if (p && p.length) {
    PROJECTS = p.map(normProject);
    renderGrid();
  }
  renderClients(c || FALLBACK_CLIENTS);
  renderReviews(r || []);
  renderLiveProjects(lp || []);
}

/* ----- Individual Profiles Tabs ----- */
const tabsEl = $('#tabs');
if (tabsEl) {
  tabsEl.innerHTML = Object.entries(TEAM).map(([id, t]) => `<button type="button" role="tab" data-tab="${id}">${esc(t.role)}</button>`).join('');
}
function showProfile(id) {
  const t = TEAM[id], panel = $('#panel');
  if (!t || !panel) return;
  $$('#tabs button').forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  panel.innerHTML = `<div class="ph">${ph(id, '', 400, 500)}</div><div><h3>${esc(t.name)}</h3><p class="role">${esc(t.role)}</p><p>${esc(t.bio)}</p>
    <h4>Services</h4><div class="chips">${t.svc.map(s => `<span class="chip g">${SVC[s].title}</span>`).join('')}</div>
    ${Object.entries(t.skills).map(([g, a]) => `<h4>${esc(g)}</h4><div class="chips">${a.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>`).join('')}
    <h4>Software</h4><div class="chips">${t.tools.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
    <h4>Experience</h4><ul>${t.exp.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <button class="btn btn-p" type="button" data-filter="${t.svc[0]}">See ${esc(t.name)}'s projects</button></div>`;
  if (window.gsap && !reduce && showProfile.done) {
    gsap.from('#panel .ph', { x: -40, opacity: 0, duration: .6, ease: 'expo.out', clearProps: 'all' });
    gsap.from('#panel .ph + div', { x: 40, opacity: 0, duration: .6, ease: 'expo.out', clearProps: 'all' });
  }
  showProfile.done = true;
}
showProfile('dev');

/* ----- Interactions & Navigation ----- */
const go = h => {
  const el = $(h);
  if (!el) return;
  lenis ? lenis.scrollTo(el, { offset: -72 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};

function preselectService(serviceName) {
  const sel = $('#cform [name="service"]');
  if (sel && serviceName) {
    sel.value = serviceName;
    sel.dispatchEvent(new Event('change'));
  }
}

document.addEventListener('click', e => {
  const qBtn = e.target.closest('[data-quote-service]');
  if (qBtn) {
    e.preventDefault();
    preselectService(qBtn.dataset.quoteService);
    document.body.classList.remove('menu');
    go('#contact');
    setTimeout(() => $('#cform [name="name"]')?.focus({ preventScroll: true }), 450);
    return;
  }
  const a = e.target.closest('a[href^="#"]'), f = e.target.closest('[data-filter]'), o = e.target.closest('[data-open]'), fb = e.target.closest('#filters button'), tb = e.target.closest('#tabs button');
  if (fb) return setFilter(fb.dataset.f);
  if (tb) return showProfile(tb.dataset.tab);
  if (f) { setFilter(f.dataset.filter); return go('#portfolio'); }
  if (o) { showProfile(o.dataset.open); return go('#profiles'); }
  if (a && a.getAttribute('href').length > 1) {
    e.preventDefault();
    document.body.classList.remove('menu');
    const burgerBtn = $('#burger');
    if (burgerBtn) burgerBtn.setAttribute('aria-expanded', 'false');
    go(a.getAttribute('href'));
  }
});

const burger = $('#burger');
if (burger) {
  burger.addEventListener('click', () => {
    const on = document.body.classList.toggle('menu');
    burger.setAttribute('aria-expanded', String(on));
  });
}

addEventListener('scroll', () => $('#hdr')?.classList.toggle('sc', scrollY > 20), { passive: true });
const spy = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

if (matchMedia('(hover:hover)').matches && !reduce) $$('#nav a').forEach(a => {
  a.addEventListener('mousemove', e => { const r = a.getBoundingClientRect(); a.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
  a.addEventListener('mouseleave', () => a.style.transform = '');
});

/* Contact form */
const cform = $('#cform');
if (cform) bindLeadForm(cform, $('#toast'));

const yr = $('#yr');
if (yr) yr.textContent = new Date().getFullYear();

/* ----- Subtle GSAP / Lenis Motion (never delays LCP) ----- */
function motion() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: .1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const FX = { left: { x: -110 }, right: { x: 110 }, up: { y: 70 }, zoom: { scale: .8 } };
    const introWait = Math.max(0, 2.6 - performance.now() / 1000);
    $$('[data-anim]').forEach(el => { // left / right / up / zoom swipe-ins; hero ones wait for the logo intro
      const early = el.getBoundingClientRect().top < innerHeight * .9;
      gsap.from(el, { ...(FX[el.dataset.anim] || FX.up), opacity: 0, duration: 1.2, ease: 'expo.out', delay: (+el.dataset.d || 0) + (early ? introWait : 0), clearProps: 'all', scrollTrigger: { trigger: el, start: 'clamp(top 90%)', once: true } });
    });
  });
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    $$('[data-wm]').forEach(w => gsap.fromTo(w, { xPercent: 5 }, { xPercent: -25, ease: 'none', scrollTrigger: { trigger: w.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1 } }));
    $$('[data-speed]').forEach(el => gsap.to(el, { y: () => -el.dataset.speed * 220, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 1 } }));
    if ($('#heroCard')) gsap.fromTo('#heroCard', { rotation: -4 }, { rotation: 0, ease: 'none', scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: 1 } });
  });
}

const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
Promise.all([loadData().catch(() => {}), loaded]).then(() => {
  motion();
  if (window.ScrollTrigger) {
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
    setTimeout(() => ScrollTrigger.refresh(), 1200);
  }
});
})();
