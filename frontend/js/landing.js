/* Shared template renderer for SOFTLINK dedicated ad landing pages & /book */
(() => {
  const {
    TEAM, SERVICES, LABEL, PROCESS_STEPS, FAQ_ITEMS,
    FALLBACK_PROJECTS, esc, api, normProject, projectCard,
    initSliders, initVideoPlayers, bindLeadForm, renderFooter
  } = window.SL;

  const LANDING_DATA = {
    mobile: {
      serviceKey: 'mobile',
      serviceName: 'Mobile App Development',
      badge: 'iOS & Android Apps &bull; Direct Developer Access',
      headline: 'Launch a Reliable Mobile App <span class="hv">Without Agency Bloat</span>',
      subheadline: 'Work directly with Abdul Haseeb—our Flutter & mobile specialist—to ship a clean, fast iOS and Android app with login, APIs, and push notifications.',
      benefits: [
        { icon: 'fa-mobile-screen-button', title: 'One Codebase for iOS & Android', desc: 'Ship to both app stores faster with Flutter, cutting duplicated engineering cost and keeping features in sync.' },
        { icon: 'fa-comments', title: 'Direct Developer Communication', desc: 'No account managers translating your specs. Speak straight to the engineer writing your app code.' },
        { icon: 'fa-shield-halved', title: 'Production-Ready Architecture', desc: 'Clean authentication, Firebase or REST API integration, push alerts, and 100% ownership of your codebase.' }
      ],
      faqs: [FAQ_ITEMS[0], FAQ_ITEMS[1], FAQ_ITEMS[4], FAQ_ITEMS[5], FAQ_ITEMS[6]]
    },
    web: {
      serviceKey: 'web',
      serviceName: 'Website Development',
      badge: 'Conversion Websites &bull; Direct Developer Access',
      headline: 'Turn Visitors Into Leads With a <span class="hv">Fast, Custom Website</span>',
      subheadline: 'Work directly with Abdul Haseeb to build a mobile-first website or booking platform engineered for speed, clarity, and search visibility.',
      benefits: [
        { icon: 'fa-gauge-high', title: 'Built for Speed & Mobile Conversion', desc: 'Lightweight code, compressed media, and clear calls to action so paid ad clicks turn into booked calls.' },
        { icon: 'fa-code', title: 'Tailored to Your Exact Workflow', desc: 'From service landing pages to booking systems and portals—built cleanly without bloated templates.' },
        { icon: 'fa-magnifying-glass-chart', title: 'SEO & Tracking Ready', desc: 'Proper heading hierarchy, schema markup, analytics hooks, and 100% ownership of your site files.' }
      ],
      faqs: [FAQ_ITEMS[0], FAQ_ITEMS[1], FAQ_ITEMS[2], FAQ_ITEMS[5], FAQ_ITEMS[6]]
    },
    video: {
      serviceKey: 'video',
      serviceName: 'Video Editing',
      badge: 'Commercials, Reels &amp; Ads &bull; Direct Editor Access',
      headline: 'Scroll-Stopping Video Edits <span class="hv">Built to Hold Attention</span>',
      subheadline: 'Work directly with Haris—our video editor—for commercial promos, social media reels, motion graphics, color grading, and crisp sound design.',
      benefits: [
        { icon: 'fa-bolt', title: 'Strong Hooks & Tight Pacing', desc: 'Every cut is structured to capture attention in the first 3 seconds and keep viewers watching through the CTA.' },
        { icon: 'fa-wand-magic-sparkles', title: 'Color, Sound & Motion Graphics', desc: 'Full finishing in Premiere Pro and After Effects—clean audio mastering, motion titles, and brand-matched color.' },
        { icon: 'fa-arrows-rotate', title: 'Fast Turnaround & Revisions', desc: 'Clear feedback loops directly with your editor so ad creatives and social reels ship on schedule.' }
      ],
      faqs: [FAQ_ITEMS[0], FAQ_ITEMS[1], FAQ_ITEMS[3], FAQ_ITEMS[4], FAQ_ITEMS[6]]
    },
    design: {
      serviceKey: 'design',
      serviceName: 'Graphic Design',
      badge: 'Brand Identity, Ads &amp; Print &bull; Direct Designer Access',
      headline: 'Cohesive Brand Visuals That Make Your <span class="hv">Business Unmistakable</span>',
      subheadline: 'Work directly with Naveed Sarwar—our graphic designer—for logos, ad creatives, social kits, menus, billboards, and print-ready brand collateral.',
      benefits: [
        { icon: 'fa-pen-nib', title: 'Consistent Brand Identity', desc: 'Logos, typography, and visual systems built so your ads, website, and print materials look unified.' },
        { icon: 'fa-bullhorn', title: 'Ad Creatives Built to Stand Out', desc: 'High-contrast social media graphics, banners, and promotional assets designed for digital feeds.' },
        { icon: 'fa-print', title: 'Full Source & Print-Ready Files', desc: 'You receive editable source files alongside web-optimized PNG/WebP and CMYK print-ready exports.' }
      ],
      faqs: [FAQ_ITEMS[0], FAQ_ITEMS[1], FAQ_ITEMS[4], FAQ_ITEMS[6], FAQ_ITEMS[7]]
    },
    all: {
      serviceKey: 'all',
      serviceName: 'Multiple Services',
      badge: 'One Studio &bull; Three Specialists &bull; Four Services',
      headline: 'Book Your Free Strategy Call <span class="hv">With Our Studio</span>',
      subheadline: 'Need a mobile app, website, video edits, brand design—or a coordinated launch bundle? Speak directly with the specialists who deliver the work.',
      benefits: [
        { icon: 'fa-layer-group', title: 'All Four Services Under One Roof', desc: 'Apps, websites, video editing, and graphic design—coordinated seamlessly without juggling separate freelancers.' },
        { icon: 'fa-user-check', title: 'No Account Managers or Handoffs', desc: 'Talk directly to the developer, video editor, or designer building your project from day one.' },
        { icon: 'fa-calendar-check', title: 'Clear Scope Within 48 Hours', desc: 'Leave your 30-minute strategy call with realistic timelines, transparent pricing tiers, and next steps.' }
      ],
      faqs: FAQ_ITEMS.slice(0, 6)
    }
  };

  async function initLanding() {
    const key = window.SL_LANDING_KEY || 'all';
    const data = LANDING_DATA[key] || LANDING_DATA.all;
    const cfg = window.SL_CONFIG || {};
    const calUrl = cfg.CALENDLY_URL || 'https://calendly.com/abdulhaseeb-cs-work/30min';

    const root = document.getElementById('landingMain');
    if (!root) return;

    const servicesBanner = key === 'all' ? `
      <section>
        <div class="wrap">
          <div class="sh"><h2>Everything We Deliver</h2><p>Pick a single service or bundle them together with one coordinated team.</p></div>
          <div class="svc">
            ${SERVICES.map(s => `<article class="svc-card">
              <span class="ico"><i class="fa-solid ${s.icon}"></i></span>
              <h3>${esc(s.title)}</h3>
              <p class="svc-benefit">${esc(s.benefit)}</p>
              <div class="svc-meta"><span class="chip">${esc(TEAM[s.owner].name)} &bull; ${esc(TEAM[s.owner].role)}</span></div>
              <a class="btn btn-o btn-sm" href="${esc(s.id === 'mobile' ? 'mobile-app-development.html' : s.id === 'web' ? 'website-development.html' : s.id === 'video' ? 'video-editing.html' : 'graphic-design.html')}">Explore ${esc(LABEL[s.id])}</a>
            </article>`).join('')}
          </div>
        </div>
      </section>` : '';

    root.innerHTML = `
      <section class="page-hero" id="top">
        <div class="wrap">
          <p class="pill" style="margin-bottom:18px"><i class="fa-solid fa-sparkles"></i> ${data.badge}</p>
          <h1>${data.headline}</h1>
          <p class="lead">${esc(data.subheadline)}</p>
          <div class="cta">
            <a class="hbtn hbtn-p" href="${esc(calUrl)}" target="_blank" rel="noopener" data-calendly-open>Book a Free Call <i class="fa-solid fa-calendar-check"></i></a>
            <a class="hbtn hbtn-o" href="#lead-form">Request a Quote <i class="fa-solid fa-arrow-down"></i></a>
          </div>
        </div>
      </section>

      <section id="benefits">
        <div class="wrap">
          <div class="sh"><h2>Why Clients Choose SOFTLINK</h2><p>Focused execution without agency layers or surprise retainers.</p></div>
          <div class="benefits-grid">
            ${data.benefits.map(b => `<article class="card benefit-card">
              <span class="ico"><i class="fa-solid ${b.icon}"></i></span>
              <h3>${esc(b.title)}</h3>
              <p style="color:var(--mut)">${esc(b.desc)}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>

      ${servicesBanner}

      <section class="alt" id="work">
        <div class="wrap">
          <div class="sh"><h2>Selected ${key === 'all' ? 'Studio' : esc(LABEL[key])} Work</h2><p>Recent projects delivered directly by our specialists.</p></div>
          <div class="grid" id="landingGrid"></div>
        </div>
      </section>

      <section id="process">
        <div class="wrap">
          <div class="sh"><h2>How We Work</h2><p>Four clear steps from your first call to final delivery.</p></div>
          <div class="process-grid">
            ${PROCESS_STEPS.map(st => `<article class="card step-card">
              <div class="step-top"><span class="step-num">${esc(st.num)}</span><span class="step-ico"><i class="fa-solid ${st.icon}"></i></span></div>
              <h3>${esc(st.title)}</h3>
              <p>${esc(st.desc)}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>

      <section class="alt" id="testimonial">
        <div class="wrap">
          <div class="sh"><h2>Client Feedback</h2></div>
          <article class="card testi-card">
            <div class="stars" aria-label="Client testimonial placeholder">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
            <p style="font-size:1.1rem;color:var(--ink)">"[ADD REAL TESTIMONIAL — Replace this block with an approved client quote and project result for ${esc(data.serviceName)}.]"</p>
            <div class="rev-by"><b>[CLIENT NAME]</b><span>[CLIENT COMPANY / ROLE]</span></div>
          </article>
        </div>
      </section>

      <section id="faq">
        <div class="wrap">
          <div class="sh"><h2>Common Questions</h2></div>
          <div class="faq-list" id="landingFaq">
            ${data.faqs.map((item, idx) => `<article class="card faq-item">
              <h3 class="faq-h">
                <button type="button" class="faq-q" aria-expanded="false" aria-controls="lfaq-a-${idx}" id="lfaq-q-${idx}">
                  <span>${esc(item.q)}</span>
                  <i class="fa-solid fa-plus" aria-hidden="true"></i>
                </button>
              </h3>
              <div class="faq-a" id="lfaq-a-${idx}" role="region" aria-labelledby="lfaq-q-${idx}" hidden>
                <p>${esc(item.a)}</p>
              </div>
            </article>`).join('')}
          </div>
        </div>
      </section>

      <section class="alt" id="book">
        <div class="wrap">
          <div class="card book-cta-card">
            <div>
              <h2>Book Your Free Strategy Call</h2>
              <p class="lead" style="color:#4B4982;margin:12px 0 0">Click below to pick a 30-minute time slot directly with our team—or send your project details using the quick form right below.</p>
            </div>
            <div class="book-cta-actions">
              <a class="hbtn hbtn-p" href="${esc(calUrl)}" target="_blank" rel="noopener" data-calendly-open>
                Book a Free 30-Min Call <i class="fa-solid fa-calendar-check"></i>
              </a>
              <span class="book-note"><i class="fa-solid fa-clock"></i> 30 minutes &bull; Free consultation via Calendly</span>
            </div>
          </div>
        </div>
      </section>

      <section id="lead-form">
        <div class="wrap contact">
          <div>
            <h2>Prefer to Send Details First?</h2>
            <p class="lead">Fill out this short form with your project goals and budget tier. We will reply with a plan from the right specialist.</p>
            <div class="contact-links">
              <a href="mailto:${esc(cfg.BUSINESS_EMAIL || 'softlink.connect@gmail.com')}" data-cfg-email><i class="fa-solid fa-envelope"></i> ${esc(cfg.BUSINESS_EMAIL || 'softlink.connect@gmail.com')}</a>
              <a href="${esc(cfg.WHATSAPP_URL || 'https://wa.me/923305174366')}" target="_blank" rel="noopener" data-cfg-wa data-cfg-text="false"><i class="fa-brands fa-whatsapp"></i> WhatsApp: ${esc(cfg.WHATSAPP_DISPLAY || '+92 3305174366')}</a>
            </div>
          </div>
          <iframe name="hidden_iframe" title="form target" hidden></iframe>
          <form class="card" id="cform" method="POST" target="hidden_iframe" action="https://docs.google.com/forms/d/e/1FAIpQLSfu4I7Qq9L1tViIGDm6NCTyIUR5VJyOx3H_PYCnPzOfSz0Qbw/formResponse" novalidate>
            <div class="f2">
              <label>Name *<input name="name" required minlength="2" maxlength="80" placeholder="Your full name"></label>
              <label>Email *<input type="email" name="email" required maxlength="120" placeholder="you@company.com"></label>
            </div>
            <div class="f2">
              <label>Service Needed *<select name="service" required></select></label>
              <label>Budget Range *<select name="budget" required></select></label>
            </div>
            <label>Phone (optional)<input type="tel" name="phone" maxlength="40" placeholder="+1 (555) 000-0000"></label>
            <label>Message *<textarea name="message" rows="4" required minlength="10" maxlength="3000" placeholder="Tell us about your project, goals, and timeline..."></textarea></label>
            <input type="hidden" name="entry.2005620554">
            <input type="hidden" name="entry.1045781291">
            <input type="hidden" name="entry.1166974658">
            <input type="hidden" name="entry.1065046570">
            <input type="hidden" name="entry.839337160">
            <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
            <button class="btn btn-p" type="submit">Request Free Strategy &amp; Quote <i class="fa-solid fa-paper-plane"></i></button>
            <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
          </form>
        </div>
      </section>
    `;

    /* Bind FAQ accordion */
    const faqEl = document.getElementById('landingFaq');
    if (faqEl) {
      faqEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.faq-q');
        if (!btn) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const panel = document.getElementById(btn.getAttribute('aria-controls'));
        btn.setAttribute('aria-expanded', String(!expanded));
        if (panel) panel.hidden = expanded;
      });
    }

    /* Bind lead form with pre-selected service */
    bindLeadForm(document.getElementById('cform'), document.getElementById('toast'), {
      defaultService: data.serviceName
    });

    /* Render footer */
    renderFooter(document.getElementById('siteFooter'));

    /* Render fallback portfolio items immediately, then sync from Supabase */
    const drawLandingProjects = (raw) => {
      const all = raw.map(normProject);
      const items = key === 'all'
        ? ['mobile', 'web', 'video', 'design'].map(c => all.find(p => p.cat === c)).filter(Boolean).slice(0, 3)
        : all.filter(p => p.cat === key).slice(0, 3);
      const grid = document.getElementById('landingGrid');
      if (grid) {
        grid.innerHTML = items.map((p, i) => projectCard(p, i, false, 'grid')).join('');
        initSliders(grid);
        initVideoPlayers(grid);
      }
    };
    drawLandingProjects(FALLBACK_PROJECTS);

    try {
      const liveList = await api('/projects');
      if (liveList && liveList.length) drawLandingProjects(liveList);
    } catch {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLanding);
  } else {
    initLanding();
  }
})();
