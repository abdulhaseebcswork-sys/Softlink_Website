/* Shared helpers + team, service, process, FAQ, portfolio, and lead form utilities for SOFTLINK */
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cfg = window.SL_CONFIG || {};
const API = (cfg.API || '').replace(/\/$/, '');

/* Public URLs from Supabase Storage or relative assets */
const asset = u => {
  if (!u) return '';
  if (/^https?:\/\//.test(u) || u.startsWith('data:')) return u;
  if (u.startsWith('/uploads/')) return API ? API + u : u;
  return u;
};

/* Map local PNG/JPG assets to pre-generated WebP thumbnails (keeps original as fallback) */
const toWebp = u => {
  if (!u || /^https?:\/\//.test(u) || u.startsWith('data:') || u.endsWith('.webp') || u.endsWith('.mp4')) return u;
  if (u.startsWith('projects/') && /\.(jpe?g|png)$/i.test(u)) {
    return 'images/webp/' + u.replace(/\.(jpe?g|png)$/i, '.webp');
  }
  if (/^images\/team-[^/]+\.(jpe?g|png)$/i.test(u)) {
    return 'images/webp/team/' + u.slice('images/'.length).replace(/\.(jpe?g|png)$/i, '.webp');
  }
  if (/^images\/logos\/.+\.(jpe?g|png)$/i.test(u)) {
    return 'images/webp/' + u.slice('images/'.length).replace(/\.(jpe?g|png)$/i, '.webp');
  }
  return u;
};

const videoPoster = u => {
  if (!u || /^https?:\/\//.test(u)) return '';
  if (u.startsWith('projects/') && /\.mp4$/i.test(u)) {
    return 'images/webp/videos/' + u.slice('projects/'.length).replace(/\.mp4$/i, '.webp');
  }
  return '';
};

const imgTag = (src, alt, attrs = '') => {
  const w = toWebp(src);
  const fb = w && w !== src ? ` data-fb="${esc(src)}" onerror="if(this.dataset.fb){var f=this.dataset.fb;this.removeAttribute('data-fb');this.src=f;}"` : '';
  return `<img src="${esc(w || src)}" alt="${esc(alt)}"${fb} ${attrs}>`;
};

/* Unified API that queries Supabase directly while maintaining backward compatibility */
async function api(path, opts = {}) {
  const sbApi = window.SL_SUPABASE;

  if (sbApi && window.supabase) {
    try {
      const p = path.split('?')[0];

      if (opts.method === 'POST') {
        if (p === '/reviews') {
          return await sbApi.submitReview(opts.body || {});
        }
        if (p === '/inquiries') {
          return await sbApi.submitInquiry(opts.body || {});
        }
        if (p === '/chat/sessions') {
          const sess = await sbApi.createChatSession(opts.body || {});
          return { id: sess.id, token: sess.id };
        }
        const mMatch = p.match(/^\/chat\/sessions\/([^/]+)\/messages$/);
        if (mMatch) {
          const msg = await sbApi.sendChatMessage(mMatch[1], opts.body?.text, 'client');
          return { ok: true, n: 1, id: msg.id };
        }
      } else {
        if (p === '/projects') {
          const list = await sbApi.getProjects();
          if (list && list.length) return list;
          return FALLBACK_PROJECTS;
        }
        if (p === '/clients') {
          const list = await sbApi.getClients();
          if (list && list.length) return list;
          return FALLBACK_CLIENTS;
        }
        if (p === '/reviews') {
          const list = await sbApi.getReviews();
          return list || [];
        }
        if (p === '/live-projects') {
          const list = await sbApi.getLiveProjects();
          return list || [];
        }
        const msgMatch = p.match(/^\/chat\/sessions\/([^/]+)\/messages$/);
        if (msgMatch) {
          const sess = await sbApi.getChatSession(msgMatch[1]);
          const msgs = await sbApi.getChatMessages(msgMatch[1]);
          return { status: sess?.status || 'open', messages: msgs };
        }
      }
    } catch (sbErr) {
      if (opts.method === 'POST') throw sbErr;
      console.warn('Supabase request fallback:', sbErr.message);
      const p = path.split('?')[0];
      if (p === '/projects') return FALLBACK_PROJECTS;
      if (p === '/clients') return FALLBACK_CLIENTS;
      if (p === '/live-projects') return [];
      if (p === '/reviews') return [];
    }
  }

  if (API) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), opts.timeout || 6000);
    try {
      const r = await fetch(API + '/api' + path, {
        method: opts.method || 'GET',
        signal: ctl.signal,
        headers: { ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) },
        body: opts.body ? JSON.stringify(opts.body) : undefined
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), { status: r.status });
      return j;
    } finally { clearTimeout(t); }
  }

  const p = path.split('?')[0];
  if (p === '/projects') return FALLBACK_PROJECTS;
  if (p === '/clients') return FALLBACK_CLIENTS;
  if (p === '/reviews') return [];

  throw new Error('Database service unavailable');
}

/* ===== Team & Services ===== */
const TEAM = {
  dev: {
    name: 'Abdul Haseeb',
    role: 'App & Website Developer',
    img: 'images/team-developer.jpg',
    pos: '50% 20%',
    svc: ['mobile', 'web'],
    bio: 'Builds Flutter mobile apps and responsive websites, so your product and your web presence come from one person.',
    skills: {
      'Mobile apps': ['Flutter', 'Dart', 'Firebase', 'REST APIs'],
      'Websites': ['HTML & CSS', 'JavaScript', 'Responsive UI', 'Performance']
    },
    tools: ['Android Studio', 'VS Code', 'Figma', 'GitHub'],
    exp: ['3+ years in mobile development', 'Apps with login, push notifications and live data', 'Responsive business and portfolio websites']
  },
  video: {
    name: 'Haris',
    role: 'Video Editor',
    img: 'images/team-video-editor.jpg',
    pos: '50% 24%',
    svc: ['video'],
    bio: 'Turns raw footage into clean, well-paced videos for promos, social media and brand stories.',
    skills: {
      'Editing': ['Promo and short-form edits', 'Color grading', 'Sound design', 'Motion graphics']
    },
    tools: ['Premiere Pro', 'After Effects'],
    exp: ['Promo reels and social media cuts', 'Color correction and audio cleanup', 'Motion titles and transitions']
  },
  design: {
    name: 'Naveed Sarwar',
    role: 'Graphic Designer',
    img: 'images/team-graphic-designer.jpg',
    pos: '50% 18%',
    svc: ['design'],
    bio: 'Designs logos, social media graphics and print material that keep your brand consistent everywhere.',
    skills: {
      'Design': ['Logo and brand identity', 'Social media graphics', 'Print layouts', 'Typography']
    },
    tools: ['Photoshop', 'Illustrator', 'Figma'],
    exp: ['Brand identity kits', 'Social media and ad creatives', 'Flyers, banners and print files']
  }
};

const SERVICES = [
  {
    id: 'mobile',
    title: 'Mobile App Development',
    selectValue: 'Mobile App Development',
    owner: 'dev',
    icon: 'fa-mobile-screen',
    benefit: 'Launch reliable iOS & Android apps built to retain users and grow revenue.',
    text: 'Cross-platform Flutter apps with secure login, real-time data, and clean interfaces.'
  },
  {
    id: 'web',
    title: 'Website Development',
    selectValue: 'Website Development',
    owner: 'dev',
    icon: 'fa-code',
    benefit: 'Turn visitors into qualified leads with fast, conversion-focused websites.',
    text: 'Responsive websites, landing pages, and web apps built for speed and search visibility.'
  },
  {
    id: 'video',
    title: 'Video Editing',
    selectValue: 'Video Editing',
    owner: 'video',
    icon: 'fa-film',
    benefit: 'Capture attention in the first 3 seconds with high-retention video edits.',
    text: 'Promo ads, reels, YouTube cuts, color grading, sound design, and motion graphics.'
  },
  {
    id: 'design',
    title: 'Graphic Design',
    selectValue: 'Graphic Design',
    owner: 'design',
    icon: 'fa-pen-nib',
    benefit: 'Stand out across ads, social feeds, and print with cohesive brand visuals.',
    text: 'Logos, brand identity kits, social media ad creatives, menus, and print materials.'
  }
];

const LABEL = { mobile: 'Mobile Apps', web: 'Websites', video: 'Video Editing', design: 'Graphic Design' };
const SVC = Object.fromEntries(SERVICES.map(s => [s.id, s]));
const OWNER = { mobile: 'dev', web: 'dev', video: 'video', design: 'design' };

const SERVICE_SELECT_OPTIONS = [
  'Mobile App Development',
  'Website Development',
  'Video Editing',
  'Graphic Design',
  'Multiple Services'
];

const SERVICE_PARAM_MAP = {
  mobile: 'Mobile App Development',
  app: 'Mobile App Development',
  apps: 'Mobile App Development',
  web: 'Website Development',
  website: 'Website Development',
  websites: 'Website Development',
  video: 'Video Editing',
  design: 'Graphic Design',
  graphic: 'Graphic Design',
  multiple: 'Multiple Services',
  bundle: 'Multiple Services'
};

const BUDGET_GROUPS = [
  {
    label: 'Website Development',
    service: 'Website Development',
    options: [
      'Website Development — Basic ($500–$1k)',
      'Website Development — Standard ($1k–$1.5k)',
      'Website Development — Premium ($2k+)'
    ]
  },
  {
    label: 'Mobile App Development',
    service: 'Mobile App Development',
    options: [
      'Mobile App Development — Basic ($500–$1k)',
      'Mobile App Development — Standard ($1k–$1.5k)',
      'Mobile App Development — Premium ($2k+)'
    ]
  },
  {
    label: 'Video Editing',
    service: 'Video Editing',
    options: [
      'Video Editing — Basic ($500–$1k)',
      'Video Editing — Standard ($1k–$1.5k)',
      'Video Editing — Premium ($2k+)'
    ]
  },
  {
    label: 'Graphic Design',
    service: 'Graphic Design',
    options: [
      'Graphic Design — Basic ($500–$1k)',
      'Graphic Design — Standard ($1k–$1.5k)',
      'Graphic Design — Premium ($2k+)'
    ]
  },
  {
    label: 'Multiple Services / Bundle',
    service: 'Multiple Services',
    options: [
      'Multiple Services — Basic ($500–$1k)',
      'Multiple Services — Standard ($1k–$1.5k)',
      'Multiple Services — Premium ($2k+)'
    ]
  }
];

const PROCESS_STEPS = [
  {
    num: '01',
    icon: 'fa-phone-volume',
    title: 'Free Strategy Call',
    desc: 'We meet for 30 minutes to discuss your goals, timeline, and budget directly with the specialist leading your work.'
  },
  {
    num: '02',
    icon: 'fa-file-signature',
    title: 'Proposal & Timeline',
    desc: 'You receive a clear scope, milestone schedule, and fixed pricing within 24–48 hours—no hidden retainers.'
  },
  {
    num: '03',
    icon: 'fa-arrows-spin',
    title: 'Build / Create & Weekly Updates',
    desc: 'We execute in focused sprints with weekly progress previews so you can review and steer work early.'
  },
  {
    num: '04',
    icon: 'fa-rocket',
    title: 'Delivery & Support',
    desc: 'We hand over all final code, assets, and source files, then stay available for launch checks and post-delivery support.'
  }
];

const FAQ_ITEMS = [
  {
    q: 'What is the typical pricing range for each service?',
    a: 'Across Website Development, Mobile App Development, Video Editing, and Graphic Design, projects generally fall into three tiers: Basic ($500–$1,000) for focused single deliverables, Standard ($1,000–$1,500) for multi-screen or multi-asset scopes, and Premium ($2,000+) for full custom builds or ongoing retainers. Exact pricing is confirmed after your free strategy call.'
  },
  {
    q: 'How long does a typical project take?',
    a: 'Graphic design packages and short-form video edits usually deliver in 3–10 business days. Conversion websites typically take 2–4 weeks, while cross-platform mobile apps range from 4–8+ weeks depending on features and integrations.'
  },
  {
    q: 'Can you work across US and UK time zones?',
    a: 'Yes. We actively work with clients across US (EST, CST, PST), UK (GMT/BST), and international time zones, scheduling strategy calls and weekly check-ins during your regular business hours.'
  },
  {
    q: 'Which communication tools do you use?',
    a: 'You communicate directly with your specialist via Slack, WhatsApp, email, and scheduled Google Meet or Zoom video calls—no account managers acting as middlemen.'
  },
  {
    q: 'What is your revisions policy?',
    a: 'Every milestone includes structured revision rounds (typically 2–3 rounds per phase) so we refine layouts, cuts, or app flows until they match the agreed brief.'
  },
  {
    q: 'Do you provide post-delivery support?',
    a: 'Yes. Development projects include a post-launch bug-fix warranty window, and we offer optional ongoing maintenance, new feature sprints, or monthly video and design support.'
  },
  {
    q: 'Who owns the source files and code once the project is finished?',
    a: 'You do. Upon final payment, you receive 100% ownership of the custom codebase, repositories, design source files, and exported media deliverables.'
  },
  {
    q: 'Can we bundle multiple services together?',
    a: 'Yes—bundling (such as a website plus brand identity and launch promo video) is one of our biggest advantages. All three specialists coordinate under one roof so your launch looks and works seamlessly.'
  }
];

/* Problem & Result mapping for both fallback and Supabase projects */
const PROJECT_OUTCOMES = {
  'Flutter E-Commerce App': {
    problem: 'Client needed a fast cross-platform mobile storefront with cart and order tracking.',
    result: 'Delivered Android & iOS Flutter app with full checkout flow. [ADD REAL METRIC / RESULT]'
  },
  'Barcelona Taxi Transfer': {
    problem: 'Local fleet needed an online booking flow to replace manual phone reservations.',
    result: 'Launched responsive transfer booking platform with instant quotes. [ADD REAL METRIC / RESULT]'
  },
  'College Alert System': {
    problem: 'Campus needed an instant way to reach students and faculty during urgent notices.',
    result: 'Built real-time Firebase push alert app for campus-wide broadcasts. [ADD REAL METRIC / RESULT]'
  },
  'Five Guys Kitchen Website': {
    problem: 'Restaurant brand needed an interactive digital menu and location showcase.',
    result: 'Delivered responsive menu portal with promo video integration. [ADD REAL METRIC / RESULT]'
  },
  'Digital Art Gallery App': {
    problem: 'Independent artists needed a mobile showcase built for browsing high-res artwork.',
    result: 'Shipped curated Flutter gallery experience for collectors. [ADD REAL METRIC / RESULT]'
  },
  'Global Time Zone Pro': {
    problem: 'Remote teams struggled with quick offline world-clock and meeting conversions.',
    result: 'Delivered lightweight utility app with instant timezone planner. [ADD REAL METRIC / RESULT]'
  },
  'NDSA Community App': {
    problem: 'Organization needed a central mobile hub for directory, events, and group updates.',
    result: 'Built cross-platform community app with feeds and event signups. [ADD REAL METRIC / RESULT]'
  },
  'Commercial Product Reel': {
    problem: 'Brand needed a high-impact commercial edit to showcase product features in paid ads.',
    result: 'Delivered color-graded commercial reel with custom sound design. [ADD REAL METRIC / RESULT]'
  },
  'Fast-Paced Promo Reel': {
    problem: 'Studio needed an energetic sizzle reel built to hold viewer attention on social.',
    result: 'Produced dynamic rhythmic cut with custom transitions. [ADD REAL METRIC / RESULT]'
  },
  'Motion Graphics & Visual Effects': {
    problem: 'Campaign needed stylized VFX and animated titles to elevate raw footage.',
    result: 'Delivered synced motion-graphics edit ready for multi-channel ads. [ADD REAL METRIC / RESULT]'
  },
  'Cinematic Visual Narrative': {
    problem: 'Client needed raw clips transformed into a cohesive cinematic brand story.',
    result: 'Delivered graded story-driven cut with atmospheric audio mix. [ADD REAL METRIC / RESULT]'
  },
  'Documentary Feature Cut': {
    problem: 'Long-form interview and archival footage needed structured narrative pacing.',
    result: 'Edited complete documentary sequence with clean voiceover mix. [ADD REAL METRIC / RESULT]'
  },
  'Social Media Viral Cut': {
    problem: 'Short-form channels needed high-retention vertical hooks for Reels and Shorts.',
    result: 'Delivered vertical 9:16 retention edits with captions. [ADD REAL METRIC / RESULT]'
  },
  'City Billboard Campaign': {
    problem: 'Client needed high-contrast outdoor billboards readable at highway speeds.',
    result: 'Delivered print-ready large-format campaign series. [ADD REAL METRIC / RESULT]'
  },
  'Fine Dining Restaurant Menu': {
    problem: 'Restaurant needed print menus that elevated dining perception and dish hierarchy.',
    result: 'Designed multi-page editorial menu suite ready for press. [ADD REAL METRIC / RESULT]'
  },
  'Executive Business Card Suite': {
    problem: 'Leadership team needed cohesive, print-ready corporate stationery.',
    result: 'Delivered CMYK vector business card suite across multiple concepts. [ADD REAL METRIC / RESULT]'
  }
};

/* Used if Supabase cannot be reached */
const FALLBACK_PROJECTS = [
  {
    id: 'p-dev-1', cat: 'mobile', title: 'Flutter E-Commerce App',
    desc: 'High-performance shopping app with secure authentication, category browsing, cart management, and order tracking.',
    tags: ['Flutter', 'Dart', 'E-Commerce', 'REST API'],
    img: 'projects/app developer & web developer/ecommerce app.jpeg',
    images: ['projects/app developer & web developer/ecommerce app.jpeg'],
    video: '', featured: true, sample: false, sort_order: 1
  },
  {
    id: 'p-dev-2', cat: 'web', title: 'Barcelona Taxi Transfer',
    desc: 'Comprehensive airport transfer and city taxi booking platform with interactive fleet showcase and instant reservation.',
    tags: ['Next.js', 'Web Development', 'Booking System', 'Responsive'],
    img: 'projects/app developer & web developer/Barcelona Taxi Transfer 1.png',
    images: [
      'projects/app developer & web developer/Barcelona Taxi Transfer 1.png',
      'projects/app developer & web developer/Barcelona taxi transfer 2.png',
      'projects/app developer & web developer/Barcelona Taxi Transfer 3.png'
    ],
    video: '', featured: true, sample: false, sort_order: 2
  },
  {
    id: 'p-dev-3', cat: 'mobile', title: 'College Alert System',
    desc: 'Campus notification and emergency communication platform providing real-time alerts and notices to students and faculty.',
    tags: ['Flutter', 'Firebase', 'Push Notifications', 'Mobile App'],
    img: 'projects/app developer & web developer/collage alert app.jpeg',
    images: [
      'projects/app developer & web developer/collage alert app.jpeg',
      'projects/app developer & web developer/collage alert app 2.jpeg'
    ],
    video: '', featured: true, sample: false, sort_order: 3
  },
  {
    id: 'p-dev-4', cat: 'web', title: 'Five Guys Kitchen Website',
    desc: 'Interactive restaurant branding and digital menu portal featuring dynamic food showcases and location information.',
    tags: ['Web Design', 'UI/UX', 'JavaScript', 'Menu Showcase'],
    img: 'projects/app developer & web developer/five guys 1.jpeg',
    images: [
      'projects/app developer & web developer/five guys 1.jpeg',
      'projects/app developer & web developer/five guys 2.jpeg',
      'projects/app developer & web developer/five guys 3.jpeg'
    ],
    video: 'projects/app developer & web developer/five guys video.mp4',
    featured: false, sample: false, sort_order: 4
  },
  {
    id: 'p-dev-5', cat: 'mobile', title: 'Digital Art Gallery App',
    desc: 'Curated virtual art gallery application connecting independent digital artists with art collectors worldwide.',
    tags: ['Flutter', 'UI/UX', 'Mobile App', 'Art Showcase'],
    img: 'projects/app developer & web developer/art gallery 1.jpeg',
    images: [
      'projects/app developer & web developer/art gallery 1.jpeg',
      'projects/app developer & web developer/art gallery 2.jpeg'
    ],
    video: '', featured: false, sample: false, sort_order: 5
  },
  {
    id: 'p-dev-6', cat: 'mobile', title: 'Global Time Zone Pro',
    desc: 'Utility application featuring interactive world clock, timezone conversion, meeting planner, and offline search.',
    tags: ['Flutter', 'Mobile', 'Timezone', 'Utility'],
    img: 'projects/app developer & web developer/time zone 1.jpeg',
    images: [
      'projects/app developer & web developer/time zone 1.jpeg',
      'projects/app developer & web developer/time zone 2.jpeg'
    ],
    video: '', featured: false, sample: false, sort_order: 6
  },
  {
    id: 'p-dev-7', cat: 'mobile', title: 'NDSA Community App',
    desc: 'Community mobile platform with member directory, announcement feeds, event registration, and group chat.',
    tags: ['Mobile App', 'Android', 'Community', 'Cross-Platform'],
    img: 'projects/app developer & web developer/ndsa app.jpeg',
    images: ['projects/app developer & web developer/ndsa app.jpeg'],
    video: '', featured: false, sample: false, sort_order: 7
  },
  {
    id: 'p-vid-1', cat: 'video', title: 'Commercial Product Reel',
    desc: 'Cinematic promotional commercial edit highlighting product features, sound design, and motion titles.',
    tags: ['Premiere Pro', 'Commercial', 'Sound Design', 'Color Grading'],
    img: '', images: [], video: 'projects/video editor/vid4.mp4',
    featured: true, sample: false, sort_order: 10
  },
  {
    id: 'p-vid-2', cat: 'video', title: 'Fast-Paced Promo Reel',
    desc: 'High-energy studio showcase featuring dynamic motion transitions, rhythmic cuts, and modern aesthetic styling.',
    tags: ['After Effects', 'Transitions', 'Fast Cut', 'Sound Design'],
    img: '', images: [], video: 'projects/video editor/vid6.mp4',
    featured: true, sample: false, sort_order: 11
  },
  {
    id: 'p-vid-3', cat: 'video', title: 'Motion Graphics & Visual Effects',
    desc: 'Creative motion edit combining stylized visual effects, synchronized audio beats, and title typography.',
    tags: ['After Effects', 'VFX', 'Motion Graphics', 'Visuals'],
    img: '', images: [], video: 'projects/video editor/vid2.mp4',
    featured: true, sample: false, sort_order: 12
  },
  {
    id: 'p-vid-4', cat: 'video', title: 'Cinematic Visual Narrative',
    desc: 'Cinematic story-driven edit with atmospheric sound design, delicate color grading, and pacing control.',
    tags: ['Cinematic', 'Color Grading', 'Storytelling'],
    img: '', images: [], video: 'projects/video editor/vid 1.mp4',
    featured: false, sample: false, sort_order: 13
  },
  {
    id: 'p-vid-5', cat: 'video', title: 'Documentary Feature Cut',
    desc: 'Documentary-style sequence with ambient soundscapes, archival footage integration, and narrative voiceover.',
    tags: ['Documentary', 'Narrative', 'Audio Mastering'],
    img: '', images: [], video: 'projects/video editor/vid3.mp4',
    featured: false, sample: false, sort_order: 14
  },
  {
    id: 'p-vid-6', cat: 'video', title: 'Social Media Viral Cut',
    desc: 'Vertical high-retention video edit optimized for TikTok, Instagram Reels, and YouTube Shorts algorithms.',
    tags: ['Shorts', 'Reels', 'Retention Cut'],
    img: '', images: [], video: 'projects/video editor/vid5.mp4',
    featured: false, sample: false, sort_order: 15
  },
  {
    id: 'p-des-1', cat: 'design', title: 'City Billboard Campaign',
    desc: 'Large format outdoor billboard banner designed for highway visibility with bold typography and high-contrast color scheme.',
    tags: ['Billboard', 'Outdoor Advertising', 'Print Design'],
    img: 'projects/graphic designer/billboards/bil1.jpg',
    images: [
      'projects/graphic designer/billboards/bil1.jpg',
      'projects/graphic designer/billboards/bil2.jpg',
      'projects/graphic designer/billboards/bil3.jpg',
      'projects/graphic designer/billboards/bil4.jpg',
      'projects/graphic designer/billboards/bil5.jpg',
      'projects/graphic designer/billboards/bil6.jpg',
      'projects/graphic designer/billboards/bil7.jpg',
      'projects/graphic designer/billboards/bil8.jpg',
      'projects/graphic designer/billboards/bil9.jpg',
      'projects/graphic designer/billboards/bil10.jpg',
      'projects/graphic designer/billboards/bil12.jpg',
      'projects/graphic designer/billboards/bil14.jpg',
      'projects/graphic designer/billboards/bil15.jpg',
      'projects/graphic designer/billboards/bil16.jpg',
      'projects/graphic designer/billboards/bil17.jpg',
      'projects/graphic designer/billboards/bil18.jpg'
    ],
    video: '', featured: true, sample: false, sort_order: 20
  },
  {
    id: 'p-des-2', cat: 'design', title: 'Fine Dining Restaurant Menu',
    desc: 'Elegant restaurant menu cards with structured section layouts, appetite appeal, and refined editorial typography.',
    tags: ['Menu Card', 'Restaurant', 'Editorial Design'],
    img: 'projects/graphic designer/menu-cards/menu1.jpg',
    images: [
      'projects/graphic designer/menu-cards/menu1.jpg',
      'projects/graphic designer/menu-cards/menu2.jpg',
      'projects/graphic designer/menu-cards/menu3.jpg',
      'projects/graphic designer/menu-cards/menu4.jpg'
    ],
    video: '', featured: true, sample: false, sort_order: 21
  },
  {
    id: 'p-des-3', cat: 'design', title: 'Executive Business Card Suite',
    desc: 'Minimalist double-sided corporate business card concepts prepared with CMYK print-ready vector specifications.',
    tags: ['Business Cards', 'Corporate Identity', 'Stationery'],
    img: 'projects/graphic designer/business-cards/bus1.jpg',
    images: [
      'projects/graphic designer/business-cards/bus1.jpg',
      'projects/graphic designer/business-cards/bus2.jpg',
      'projects/graphic designer/business-cards/bus3.jpg',
      'projects/graphic designer/business-cards/bus4.jpg',
      'projects/graphic designer/business-cards/bus5.jpg',
      'projects/graphic designer/business-cards/bus6.jpg',
      'projects/graphic designer/business-cards/bus7.jpg'
    ],
    video: '', featured: true, sample: false, sort_order: 22
  },
  {
    id: 'p-des-brochures', cat: 'design', title: 'Corporate Tri-Fold Brochure',
    desc: 'Professional 6-panel tri-fold brochure with infographics, company profiles, and service summaries.',
    tags: ['Brochure', 'Tri-Fold', 'Corporate Print', 'InDesign'],
    img: 'projects/graphic designer/brochures/br1.jpg',
    images: ['projects/graphic designer/brochures/br1.jpg', 'projects/graphic designer/brochures/br2.jpg'],
    video: '', featured: false, sample: false, sort_order: 23
  },
  {
    id: 'p-des-social', cat: 'design', title: 'Social Media Promotion Creatives',
    desc: 'High-converting social media promotional creatives and advertisements crafted for digital feeds.',
    tags: ['Social Media', 'Facebook', 'Ad Creative', 'Instagram'],
    img: 'projects/graphic designer/facebook-posts/facebook1.jpg',
    images: [
      'projects/graphic designer/facebook-posts/facebook1.jpg',
      'projects/graphic designer/facebook-posts/facebook2.jpg',
      'projects/graphic designer/facebook-posts/facebook4.jpg',
      'projects/graphic designer/facebook-posts/facebook5.jpg',
      'projects/graphic designer/facebook-posts/facebook6.png',
      'projects/graphic designer/facebook-posts/facebook7.jpg',
      'projects/graphic designer/facebook-posts/facebook8.jpg',
      'projects/graphic designer/facebook-posts/facebook9.jpg'
    ],
    video: '', featured: false, sample: false, sort_order: 24
  },
  {
    id: 'p-des-standies', cat: 'design', title: 'Event Roll-Up Standee Banners',
    desc: 'Vertical 33x80 inch roll-up display banners engineered for exhibitions, trade shows, and conferences.',
    tags: ['Standee', 'Roll-Up Banner', 'Exhibition', 'Event Branding'],
    img: 'projects/graphic designer/standies/sta1.jpg',
    images: [
      'projects/graphic designer/standies/sta1.jpg',
      'projects/graphic designer/standies/sta2.jpg',
      'projects/graphic designer/standies/sta3.jpg'
    ],
    video: '', featured: false, sample: false, sort_order: 25
  },
  {
    id: 'p-des-bil3', cat: 'design', title: 'Commercial Landmark Billboard',
    desc: 'Vibrant outdoor hoarding banner optimized for maximum brand recall across urban transit hubs.',
    tags: ['Billboard', 'Outdoor', 'Vector'],
    img: 'projects/graphic designer/billboards/bil3.jpg',
    images: ['projects/graphic designer/billboards/bil3.jpg'],
    video: '', featured: false, sample: false, sort_order: 26
  },
  {
    id: 'p-des-bil5', cat: 'design', title: 'Retail Launch Billboard Banner',
    desc: 'Promotional outdoor banner announcing nationwide product launch with vibrant creative assets.',
    tags: ['Billboard', 'Retail', 'Launch'],
    img: 'projects/graphic designer/billboards/bil5.jpg',
    images: ['projects/graphic designer/billboards/bil5.jpg'],
    video: '', featured: false, sample: false, sort_order: 27
  },
  {
    id: 'p-des-bil7', cat: 'design', title: 'Urban Center Outdoor Display',
    desc: 'Premium outdoor hoarding concept blending corporate brand aesthetics with vibrant imagery.',
    tags: ['Billboard', 'Urban', 'Branding'],
    img: 'projects/graphic designer/billboards/bil7.jpg',
    images: ['projects/graphic designer/billboards/bil7.jpg'],
    video: '', featured: false, sample: false, sort_order: 28
  },
  {
    id: 'p-des-bil10', cat: 'design', title: 'Downtown Spectacular Billboard',
    desc: 'Large-scale illuminated billboard display for city-center commercial plazas.',
    tags: ['Billboard', 'Urban', 'Print'],
    img: 'projects/graphic designer/billboards/bil10.jpg',
    images: ['projects/graphic designer/billboards/bil10.jpg'],
    video: '', featured: false, sample: false, sort_order: 29
  },
  {
    id: 'p-des-bil15', cat: 'design', title: 'Airport Road Billboard Banner',
    desc: 'Sleek executive billboard advertisement installed along international airport access roads.',
    tags: ['Billboard', 'Executive', 'Outdoor'],
    img: 'projects/graphic designer/billboards/bil15.jpg',
    images: ['projects/graphic designer/billboards/bil15.jpg'],
    video: '', featured: false, sample: false, sort_order: 30
  },
  {
    id: 'p-des-bus4', cat: 'design', title: 'Dark Luxury Business Card',
    desc: 'Dark theme executive business card with premium gold foil accents and tactile texture mockup.',
    tags: ['Business Cards', 'Luxury', 'Dark UI'],
    img: 'projects/graphic designer/business-cards/bus4.jpg',
    images: ['projects/graphic designer/business-cards/bus4.jpg'],
    video: '', featured: false, sample: false, sort_order: 31
  },
  {
    id: 'p-des-bus5', cat: 'design', title: 'Modern Tech Business Card',
    desc: 'Clean tech startup business card featuring QR code integration and minimalist card architecture.',
    tags: ['Business Cards', 'Tech', 'Startup'],
    img: 'projects/graphic designer/business-cards/bus5.jpg',
    images: ['projects/graphic designer/business-cards/bus5.jpg'],
    video: '', featured: false, sample: false, sort_order: 32
  },
  {
    id: 'p-des-menu2', cat: 'design', title: 'Bistro & Cafe Menu Design',
    desc: 'Charming modern cafe menu layout highlighting specialty coffees, pastries, and lunch specials.',
    tags: ['Menu Card', 'Bistro', 'Typography'],
    img: 'projects/graphic designer/menu-cards/menu2.jpg',
    images: ['projects/graphic designer/menu-cards/menu2.jpg'],
    video: '', featured: false, sample: false, sort_order: 33
  },
  {
    id: 'p-des-fb5', cat: 'design', title: 'Seasonal Sale Creative 5',
    desc: 'Promotional discount banner with vivid contrast, sale typography, and urgency triggers.',
    tags: ['Social Media', 'Sale Banner', 'Digital Ad'],
    img: 'projects/graphic designer/facebook-posts/facebook5.jpg',
    images: ['projects/graphic designer/facebook-posts/facebook5.jpg'],
    video: '', featured: false, sample: false, sort_order: 34
  },
  {
    id: 'p-des-fb6', cat: 'design', title: 'Corporate Announcement Creative 6',
    desc: 'Official company event and product release graphic with structured brand color themes.',
    tags: ['Social Media', 'Branding', 'Corporate'],
    img: 'projects/graphic designer/facebook-posts/facebook6.png',
    images: ['projects/graphic designer/facebook-posts/facebook6.png'],
    video: '', featured: false, sample: false, sort_order: 35
  }
];

const FALLBACK_CLIENTS = [
  { name: 'Barcelona Taxi Transfer', logo: 'images/logos/barcelona-taxi-transfer.png' },
  { name: 'Five Guys Kitchen', logo: 'images/logos/five-guys-kitchen.png' },
  { name: 'My Car Wash', logo: 'images/logos/my-car-wash.png' }
];

const ph = (id, cls = '', w = 400, h = 500) => {
  const t = TEAM[id];
  return imgTag(t.img, `${t.name}, ${t.role}`, `${cls} width="${w}" height="${h}" style="object-position:${t.pos}" loading="lazy"`);
};

const normProject = p => {
  let images = [];
  if (Array.isArray(p.images) && p.images.length) {
    images = p.images.map(asset);
  } else if (p.image || p.img) {
    images = [asset(p.image || p.img)];
  }
  const cat = LABEL[p.cat] ? p.cat : 'mobile';
  const out = PROJECT_OUTCOMES[p.title] || {};
  return {
    id: p.id,
    cat,
    title: p.title,
    desc: p.desc || '',
    problem: p.problem || out.problem || `Client needed dedicated ${LABEL[cat].toLowerCase()} execution tailored to their goals.`,
    result: p.result || out.result || `${p.desc ? p.desc.split('.')[0] + '.' : 'Delivered final project files.'} [ADD REAL RESULT]`,
    tags: p.tags || [],
    img: images[0] || '',
    images,
    video: asset(p.video),
    featured: !!p.featured,
    sample: !!p.sample
  };
};

function buildMediaHtml(p) {
  if (p.video) {
    const poster = p.img || videoPoster(p.video);
    const posterHtml = poster
      ? imgTag(poster, `${p.title} video thumbnail`, 'width="800" height="500" loading="lazy"')
      : `<div class="fb"><i class="fa-solid ${SVC[p.cat].icon}"></i></div>`;
    return `<div class="vid-thumb" data-video="${esc(p.video)}" data-title="${esc(p.title)}">
      ${posterHtml}
      <button type="button" class="vid-play" aria-label="Play video preview for ${esc(p.title)}">
        <span class="vid-play-ico"><i class="fa-solid fa-play"></i></span>
        <span>Play preview</span>
      </button>
    </div>`;
  }
  if (p.images && p.images.length > 1) {
    return `<div class="th-slider" tabindex="0" role="region" aria-label="Images for ${esc(p.title)}">` +
      p.images.map(img => `<div class="th-slide">${imgTag(img, p.title, 'width="800" height="500" loading="lazy"')}</div>`).join('') +
      `</div>
      <button class="th-nav-btn th-nav-prev" type="button" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>
      <button class="th-nav-btn th-nav-next" type="button" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>
      <div class="th-dots">${p.images.map((_, idx) => `<span class="th-dot${idx === 0 ? ' active' : ''}"></span>`).join('')}</div>
      <span class="th-count"><i class="fa-solid fa-images"></i> 1/${p.images.length}</span>`;
  }
  if (p.img) {
    return imgTag(p.img, p.title, 'width="800" height="500" loading="lazy"');
  }
  return `<div class="fb"><i class="fa-solid ${SVC[p.cat].icon}"></i></div>`;
}

const PROJECT_STORE = new Map();

function projectKey(p) {
  return p.id != null ? `${p.cat}:${p.id}` : `${p.cat}:${p.title}`;
}

function projectCard(p, i, animate, layout = 'grid') {
  const o = OWNER[p.cat], t = TEAM[o];
  const media = buildMediaHtml(p);
  const anim = animate ? ` data-anim="${['left', 'up', 'right'][i % 3]}" data-d="${((i % 3) * .1).toFixed(2)}"` : '';
  const serviceName = SVC[p.cat]?.selectValue || LABEL[p.cat];
  const key = projectKey(p);
  PROJECT_STORE.set(key, p);
  const fsBtn = p.video ? '' : `<button type="button" class="proj-fs-btn" aria-label="Open ${esc(p.title)} in full screen" title="View full screen"><i class="fa-solid fa-expand" aria-hidden="true"></i></button>`;

  if (layout === 'case') {
    return `<article class="card proj proj-case" data-c="${p.cat}" data-proj-key="${esc(key)}"${anim}>
      <div class="th"><span class="chip g">${LABEL[p.cat]}${p.sample ? ' (sample)' : ''}</span>${media}${fsBtn}</div>
      <div class="pb">
        <div class="case-head"><h3>${esc(p.title)}</h3><span class="chip">${esc(serviceName)}</span></div>
        <div class="case-points">
          <div class="case-pt"><b>Problem:</b> <span>${esc(p.problem)}</span></div>
          <div class="case-pt"><b>Solution:</b> <span>${esc(p.desc)}</span></div>
          <div class="case-pt case-res"><b>Result:</b> <span>${esc(p.result)}</span></div>
        </div>
        <div class="chips">${p.tags.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
        <div class="by">
          ${ph(o, '', 34, 34)}
          <div><b>${esc(t.name)}</b><span>${esc(t.role)}</span></div>
          <a class="btn btn-p btn-sm case-cta" href="#contact" data-quote-service="${esc(serviceName)}">Get a quote</a>
        </div>
      </div>
    </article>`;
  }

  return `<article class="card proj" data-c="${p.cat}" data-proj-key="${esc(key)}"${anim}>
    <div class="th"><span class="chip g">${LABEL[p.cat]}${p.sample ? ' (sample)' : ''}</span>${media}${fsBtn}</div>
    <div class="pb">
      <h3>${esc(p.title)}</h3>
      <div class="proj-pr">
        <p><strong>Problem:</strong> ${esc(p.problem)}</p>
        <p><strong>Result:</strong> ${esc(p.result)}</p>
      </div>
      <div class="chips">${p.tags.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <div class="by">${ph(o, '', 34, 34)}<div><b>${esc(t.name)}</b><span>${esc(t.role)}</span></div></div>
    </div>
  </article>`;
}

function initSliders(root = document) {
  root.querySelectorAll('.th').forEach(th => {
    const slider = th.querySelector('.th-slider');
    if (!slider || slider.dataset.inited) return;
    slider.dataset.inited = 'true';

    const slides = slider.querySelectorAll('.th-slide');
    const prevBtn = th.querySelector('.th-nav-prev');
    const nextBtn = th.querySelector('.th-nav-next');
    const dots = th.querySelectorAll('.th-dot');
    const count = th.querySelector('.th-count');
    const total = slides.length;
    let index = 0;

    const updateUI = () => {
      dots.forEach((d, idx) => d.classList.toggle('active', idx === index));
      if (count) count.innerHTML = `<i class="fa-solid fa-images"></i> ${index + 1}/${total}`;
    };

    const goTo = (i) => {
      index = (i + total) % total;
      slider.scrollTo({ left: slider.clientWidth * index, behavior: 'smooth' });
      updateUI();
    };

    if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); goTo(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); goTo(index + 1); });

    dots.forEach((dot, dIdx) => {
      dot.style.cursor = 'pointer';
      dot.style.pointerEvents = 'auto';
      dot.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); goTo(dIdx); });
    });

    let scrollTimer;
    slider.addEventListener('scroll', () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        if (!slider.clientWidth) return;
        const newIdx = Math.round(slider.scrollLeft / slider.clientWidth);
        if (newIdx !== index && newIdx >= 0 && newIdx < total) {
          index = newIdx;
          updateUI();
        }
      }, 50);
    }, { passive: true });

    let startX = 0, startY = 0, startTime = 0;
    slider.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = Date.now();
    }, { passive: true });

    slider.addEventListener('touchend', (e) => {
      const diffX = e.changedTouches[0].clientX - startX;
      const diffY = e.changedTouches[0].clientY - startY;
      const duration = Date.now() - startTime;
      if (Math.abs(diffX) > 30 && Math.abs(diffX) > Math.abs(diffY) && duration < 600) {
        goTo(diffX < 0 ? index + 1 : index - 1);
      }
    }, { passive: true });
  });
}

/* Click-to-load video players (opens full-screen viewer when inside a project card) */
function initVideoPlayers(root = document) {
  root.querySelectorAll('.vid-thumb').forEach(box => {
    if (box.dataset.vidBound) return;
    box.dataset.vidBound = 'true';
    const play = (e) => {
      const card = box.closest('.proj[data-proj-key]');
      if (card) {
        e.stopPropagation();
        openProjectModal(card.dataset.projKey, 0, card);
        return;
      }
      const src = box.dataset.video;
      if (!src) return;
      const title = box.dataset.title || 'Project video';
      const v = document.createElement('video');
      v.src = src;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.setAttribute('aria-label', title);
      box.replaceWith(v);
      v.play().catch(() => {});
    };
    box.addEventListener('click', play);
  });
}

/* ===== Full-Screen Project Lightbox Modal ===== */
let modalState = null;

function closeProjectModal() {
  if (!modalState || modalState.el.hidden) return;
  const v = modalState.el.querySelector('video');
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
  modalState.el.hidden = true;
  document.documentElement.style.overflow = modalState.prevOverflow || '';
  if (modalState.triggerEl && typeof modalState.triggerEl.focus === 'function') {
    modalState.triggerEl.focus({ preventScroll: true });
  }
  modalState.project = null;
}

function ensureProjectModal() {
  if (modalState) return modalState;
  const el = document.createElement('div');
  el.className = 'proj-modal';
  el.id = 'slProjModal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'projModalTitle');
  el.setAttribute('data-lenis-prevent', '');
  el.hidden = true;
  el.innerHTML = `
    <div class="proj-modal-top">
      <div class="proj-modal-head">
        <span class="chip g" id="projModalCat"></span>
        <span class="proj-modal-sep" aria-hidden="true"></span>
        <h2 class="proj-modal-title" id="projModalTitle"></h2>
      </div>
      <button type="button" class="proj-modal-close" aria-label="Close full-screen project"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </div>
    <div class="proj-modal-stage" id="projModalStage"></div>
    <div class="proj-modal-pager" id="projModalPager" hidden>
      <div class="proj-modal-thumbs" id="projModalThumbs"></div>
      <div class="proj-modal-dots" id="projModalDots"></div>
    </div>
    <div class="proj-modal-info" id="projModalInfo"></div>
  `;
  document.body.appendChild(el);

  modalState = { el, project: null, index: 0, triggerEl: null, prevOverflow: '' };

  el.querySelector('.proj-modal-close').addEventListener('click', closeProjectModal);
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.id === 'projModalStage') closeProjectModal();
  });

  let touchX = 0, touchY = 0;
  const stage = el.querySelector('#projModalStage');
  stage.addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (!modalState.project || !modalState.project.images || modalState.project.images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      renderModalSlide(modalState.index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (!modalState || modalState.el.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeProjectModal(); }
    else if (e.key === 'ArrowRight' && modalState.project?.images?.length > 1) {
      e.preventDefault(); renderModalSlide(modalState.index + 1);
    } else if (e.key === 'ArrowLeft' && modalState.project?.images?.length > 1) {
      e.preventDefault(); renderModalSlide(modalState.index - 1);
    }
  });

  return modalState;
}

function renderModalSlide(nextIndex) {
  const st = modalState;
  const p = st?.project;
  if (!p) return;
  const stage = st.el.querySelector('#projModalStage');
  const pager = st.el.querySelector('#projModalPager');
  const thumbs = st.el.querySelector('#projModalThumbs');
  const dots = st.el.querySelector('#projModalDots');

  if (p.video) {
    pager.hidden = true;
    thumbs.innerHTML = '';
    dots.innerHTML = '';
    stage.innerHTML = `<video class="proj-modal-video" src="${esc(p.video)}" controls autoplay playsinline preload="auto" aria-label="${esc(p.title)}"></video>`;
    const v = stage.querySelector('video');
    if (v) v.play().catch(() => {});
    return;
  }

  const imgs = p.images || [];
  if (!imgs.length) {
    pager.hidden = true;
    thumbs.innerHTML = '';
    dots.innerHTML = '';
    stage.innerHTML = `<div class="fb" style="width:min(520px,80vw);aspect-ratio:16/10;border-radius:20px"><i class="fa-solid ${SVC[p.cat].icon}"></i></div>`;
    return;
  }

  const total = imgs.length;
  st.index = ((nextIndex % total) + total) % total;
  const src = imgs[st.index];
  stage.innerHTML = (total > 1 ? `<button type="button" class="proj-modal-nav prev" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>` : '') +
    `<img class="proj-modal-img" src="${esc(src)}" alt="${esc(p.title)} (${st.index + 1} of ${total})">` +
    (total > 1 ? `<button type="button" class="proj-modal-nav next" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>` : '');

  if (total > 1) {
    stage.querySelector('.prev').addEventListener('click', (e) => { e.stopPropagation(); renderModalSlide(st.index - 1); });
    stage.querySelector('.next').addEventListener('click', (e) => { e.stopPropagation(); renderModalSlide(st.index + 1); });
    pager.hidden = false;
    thumbs.innerHTML = imgs.map((im, idx) => `<button type="button" class="proj-modal-thumb${idx === st.index ? ' active' : ''}" data-slide="${idx}" aria-label="View image ${idx + 1}"><img src="${esc(im)}" alt=""></button>`).join('');
    dots.innerHTML = imgs.map((_, idx) => `<button type="button" class="proj-modal-dot${idx === st.index ? ' active' : ''}" data-slide="${idx}" aria-label="Slide ${idx + 1} of ${total}"></button>`).join('');
    pager.querySelectorAll('[data-slide]').forEach(btn => {
      btn.addEventListener('click', () => renderModalSlide(Number(btn.dataset.slide)));
    });
  } else {
    pager.hidden = true;
    thumbs.innerHTML = '';
    dots.innerHTML = '';
  }
}

function openProjectModal(key, startIdx = 0, triggerEl = null) {
  const p = PROJECT_STORE.get(key);
  if (!p) return;
  const st = ensureProjectModal();
  st.project = p;
  st.index = startIdx;
  st.triggerEl = triggerEl;
  st.prevOverflow = document.documentElement.style.overflow;

  const o = OWNER[p.cat], t = TEAM[o];
  const serviceName = SVC[p.cat]?.selectValue || LABEL[p.cat];

  st.el.querySelector('#projModalCat').textContent = `${LABEL[p.cat]}${p.sample ? ' (sample)' : ''}`;
  st.el.querySelector('#projModalTitle').textContent = p.title;
  const info = st.el.querySelector('#projModalInfo');
  info.innerHTML = `
    <div class="proj-modal-author">
      ${ph(o, '', 42, 42)}
      <div>
        <b>${esc(t.name)}</b>
        <span>${esc(t.role)}</span>
      </div>
    </div>
    <span class="proj-modal-sep" aria-hidden="true"></span>
    <p class="proj-modal-desc">${esc(p.desc || p.result || p.problem)}</p>
    <div class="proj-modal-actions">
      <div class="chips">${p.tags.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <a class="btn btn-p" href="#contact" data-quote-service="${esc(serviceName)}">Get a quote <i class="fa-solid fa-arrow-right"></i></a>
    </div>
  `;

  const quoteBtn = info.querySelector('[data-quote-service]');
  if (quoteBtn) {
    quoteBtn.addEventListener('click', (e) => {
      closeProjectModal();
      const form = document.getElementById('cform');
      if (form && !location.pathname.endsWith('index.html') && location.pathname !== '/') {
        e.preventDefault();
        const sel = form.querySelector('[name="service"]');
        if (sel) { sel.value = serviceName; sel.dispatchEvent(new Event('change')); }
        const target = document.getElementById('contact') || form;
        target.scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => form.querySelector('[name="name"]')?.focus({ preventScroll: true }), 400);
      }
    });
  }

  renderModalSlide(startIdx);
  document.documentElement.style.overflow = 'hidden';
  st.el.hidden = false;
  st.el.querySelector('.proj-modal-close').focus();
}

document.addEventListener('click', (e) => {
  const card = e.target.closest('.proj[data-proj-key]');
  if (!card) return;
  if (e.target.closest('.th-nav-btn, .th-dot, [data-quote-service], a, button:not(.vid-play):not(.proj-fs-btn), video')) return;
  const slider = card.querySelector('.th-slider');
  let startIdx = 0;
  if (slider && slider.clientWidth) {
    startIdx = Math.max(0, Math.round(slider.scrollLeft / slider.clientWidth));
  }
  openProjectModal(card.dataset.projKey, startIdx, card);
});

/* Keep legacy symbol for compatibility; now binds click-to-play instead of autoplaying */
function playVideos(root = document) {
  initVideoPlayers(root);
}

/* Render standardized budget dropdown options */
function renderBudgetOptions(selectedService = '') {
  return `<option value="">Select budget range...</option>` +
    BUDGET_GROUPS.map(g => `<optgroup label="${esc(g.label)}" data-service="${esc(g.service)}">` +
      g.options.map(opt => `<option value="${esc(opt)}">${esc(opt)}</option>`).join('') +
    `</optgroup>`).join('');
}

function renderServiceOptions(selectedService = '') {
  return `<option value="">Select service needed...</option>` +
    SERVICE_SELECT_OPTIONS.map(opt => `<option value="${esc(opt)}"${opt === selectedService ? ' selected' : ''}>${esc(opt)}</option>`).join('');
}

/* Shared lead form validation + Supabase / Google Form submission + Meta Pixel Lead + redirect */
function bindLeadForm(form, toastEl, options = {}) {
  if (!form || form.dataset.bound) return;
  form.dataset.bound = 'true';

  const serviceSel = form.querySelector('[name="service"]');
  const budgetSel = form.querySelector('[name="budget"]');

  if (serviceSel && !serviceSel.options.length) {
    serviceSel.innerHTML = renderServiceOptions(options.defaultService || '');
  }
  if (budgetSel && !budgetSel.options.length) {
    budgetSel.innerHTML = renderBudgetOptions(options.defaultService || '');
  }
  if (options.defaultService && serviceSel) {
    serviceSel.value = options.defaultService;
  }

  /* Pre-select from URL parameter ?service= */
  const urlSvc = new URLSearchParams(location.search).get('service');
  if (urlSvc && serviceSel) {
    const mapped = SERVICE_PARAM_MAP[urlSvc.toLowerCase()] || SERVICE_SELECT_OPTIONS.find(x => x.toLowerCase() === urlSvc.toLowerCase());
    if (mapped) serviceSel.value = mapped;
  }

  const flash = (msg, ok = true) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.toggle('bad', !ok);
    toastEl.hidden = false;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('name') || fd.get('entry.2005620554') || '').trim();
    const email = String(fd.get('email') || fd.get('entry.1045781291') || '').trim();
    const service = String(fd.get('service') || options.defaultService || '').trim();
    const budget = String(fd.get('budget') || '').trim();
    const phone = String(fd.get('phone') || fd.get('entry.1166974658') || '').trim();
    const rawMsg = String(fd.get('message') || fd.get('entry.839337160') || '').trim();
    const website = String(fd.get('website') || '').trim();

    /* Client-side validation */
    if (name.length < 2) return flash('Please enter your full name (at least 2 characters).', false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return flash('Please enter a valid email address.', false);
    if (!service) return flash('Please select the service you need.', false);
    if (!budget) return flash('Please select a budget range.', false);
    if (rawMsg.length < 10) return flash('Please describe your project (at least 10 characters).', false);

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;

    const q = new URLSearchParams(location.search);
    const fullMessage = `[Service: ${service} | Budget: ${budget}]\n\n${rawMsg}`;
    const body = {
      name,
      email,
      phone,
      location: '',
      message: fullMessage,
      website,
      source: {
        page: location.pathname,
        service,
        budget,
        referrer: document.referrer,
        utm_source: q.get('utm_source') || '',
        utm_medium: q.get('utm_medium') || '',
        utm_campaign: q.get('utm_campaign') || ''
      }
    };

    const completeSuccess = (refId) => {
      if (window.SL_TRACK && typeof window.SL_TRACK.lead === 'function') {
        window.SL_TRACK.lead(service);
      }
      form.reset();
      if (options.defaultService && serviceSel) serviceSel.value = options.defaultService;
      flash('Request received! Redirecting to confirmation...', true);
      const nextUrl = `thank-you.html?service=${encodeURIComponent(service)}${refId ? '&ref=' + encodeURIComponent(refId) : ''}`;
      setTimeout(() => { location.href = nextUrl; }, 550);
    };

    try {
      const r = await api('/inquiries', { method: 'POST', body });
      completeSuccess(r?.id || r?.ref || '');
    } catch (err) {
      if (err && err.status) {
        flash(err.message || 'Please check your form details and try again.', false);
      } else if (form.getAttribute('action') && form.getAttribute('action').includes('docs.google.com')) {
        /* Fallback to hidden Google Form submission */
        const gName = form.querySelector('[name="entry.2005620554"]');
        const gEmail = form.querySelector('[name="entry.1045781291"]');
        const gPhone = form.querySelector('[name="entry.1166974658"]');
        const gLoc = form.querySelector('[name="entry.1065046570"]');
        const gMsg = form.querySelector('[name="entry.839337160"]');
        if (gName) gName.value = name;
        if (gEmail) gEmail.value = email;
        if (gPhone) gPhone.value = phone;
        if (gLoc) gLoc.value = `${service} (${budget})`;
        if (gMsg) gMsg.value = fullMessage;
        form.submit();
        completeSuccess('');
      } else {
        flash(err?.message || 'Could not send your message right now. Please email us directly.', false);
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

/* Shared Footer HTML builder */
function renderFooter(container) {
  if (!container) return;
  const email = cfg.BUSINESS_EMAIL || 'softlink.connect@gmail.com';
  const waUrl = cfg.WHATSAPP_URL || 'https://wa.me/923305174366';
  const waDisplay = cfg.WHATSAPP_DISPLAY || '+92 3305174366';
  const igUrl = cfg.INSTAGRAM_URL || 'https://www.instagram.com/softlink.website';
  const liUrl = cfg.LINKEDIN_URL || 'https://www.linkedin.com/in/abdul-haseebworks';
  const area = cfg.SERVICE_AREA || 'Serving clients across the USA, UK & worldwide';
  const calUrl = cfg.CALENDLY_URL || 'https://calendly.com/abdulhaseeb-cs-work/30min';

  container.innerHTML = `<div class="wrap foot-grid">
    <div class="foot-brand">
      <img class="foot-logo" src="images/logo-h-dark.png" alt="SOFTLINK" width="160" height="46" loading="lazy">
      <p class="foot-area"><i class="fa-solid fa-globe"></i> <span data-cfg-area>${esc(area)}</span></p>
      <div class="foot-social">
        <a href="${esc(igUrl)}" target="_blank" rel="noopener" aria-label="SOFTLINK on Instagram"><i class="fa-brands fa-instagram"></i></a>
        <a href="${esc(liUrl)}" target="_blank" rel="noopener" aria-label="SOFTLINK on LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>
      </div>
    </div>
    <div class="foot-col">
      <h3>Contact</h3>
      <p><i class="fa-solid fa-envelope"></i> <a href="mailto:${esc(email)}" data-cfg-email>${esc(email)}</a></p>
      <p><i class="fa-brands fa-whatsapp"></i> <a href="${esc(waUrl)}" target="_blank" rel="noopener" data-cfg-wa>${esc(waDisplay)}</a></p>
    </div>
    <div class="foot-col">
      <h3>Services</h3>
      <ul class="foot-links">
        <li><a href="mobile-app-development.html">Mobile App Development</a></li>
        <li><a href="website-development.html">Website Development</a></li>
        <li><a href="video-editing.html">Video Editing</a></li>
        <li><a href="graphic-design.html">Graphic Design</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Ready to Start?</h3>
      <p>Work directly with the specialist who builds your project.</p>
      <a class="btn btn-p foot-cta" href="${esc(calUrl)}" target="_blank" rel="noopener" data-calendly-open><i class="fa-solid fa-calendar-check"></i> Book a Free Call</a>
    </div>
  </div>
  <div class="wrap foot-bottom">
    <span>&copy; <span id="yr">${new Date().getFullYear()}</span> SOFTLINK. All rights reserved.</span>
    <div class="foot-legal">
      <a href="privacy-policy.html">Privacy Policy</a>
      <a href="terms.html">Terms of Service</a>
      <a href="review.html">Leave a Review</a>
      <button type="button" class="foot-cookie-btn" data-cookie-settings>Cookie Settings</button>
    </div>
  </div>`;
}

const safeHttpUrl = u => {
  const s = String(u || '').trim();
  if (!/^https?:\/\//i.test(s)) return '';
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
};

function liveProjectCard(p, i = 0) {
  const href = safeHttpUrl(p.url);
  if (!href) return '';
  let host = href;
  try { host = new URL(href).hostname.replace(/^www\./, ''); } catch {}
  return `<article class="card live-card" data-anim="up" data-d="${((i % 3) * .08).toFixed(2)}">
    <div class="live-top">
      <span class="chip g">${esc(p.category || 'Website')}</span>
      <span class="live-badge"><i class="live-dot" aria-hidden="true"></i> Live</span>
    </div>
    <h3><a class="live-title-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a></h3>
    ${p.description ? `<p class="live-desc">${esc(p.description)}</p>` : ''}
    <div class="live-foot">
      <span class="live-host" title="${esc(href)}"><i class="fa-solid fa-globe" aria-hidden="true"></i> ${esc(host)}</span>
      <a class="btn btn-p btn-sm live-open" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Preview Live <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
    </div>
  </article>`;
}

const emptyMsg = t => `<p class="empty">${t}</p>`;
window.SL = {
  esc, asset, toWebp, videoPoster, imgTag, api,
  TEAM, SERVICES, LABEL, SVC, OWNER,
  SERVICE_SELECT_OPTIONS, SERVICE_PARAM_MAP, BUDGET_GROUPS,
  PROCESS_STEPS, FAQ_ITEMS,
  FALLBACK_PROJECTS, FALLBACK_CLIENTS,
  ph, normProject, projectCard, liveProjectCard, emptyMsg,
  initSliders, initVideoPlayers, playVideos,
  openProjectModal, closeProjectModal,
  renderBudgetOptions, renderServiceOptions, bindLeadForm, renderFooter
};
})();
