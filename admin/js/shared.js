/* Shared helpers + the team/service definitions used by the home page and the "other projects" page. */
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

/* Unified API that queries Supabase directly while maintaining exact backward compatibility */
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
        // GET requests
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
        const msgMatch = p.match(/^\/chat\/sessions\/([^/]+)\/messages$/);
        if (msgMatch) {
          const sess = await sbApi.getChatSession(msgMatch[1]);
          const msgs = await sbApi.getChatMessages(msgMatch[1]);
          return { status: sess?.status || 'open', messages: msgs };
        }
      }
    } catch (sbErr) {
      console.warn('Supabase request fallback:', sbErr.message);
      const p = path.split('?')[0];
      if (p === '/projects') return FALLBACK_PROJECTS;
      if (p === '/clients') return FALLBACK_CLIENTS;
      if (p === '/reviews') return [];
    }
  }

  // Fallback to Express backend if configured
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

/* ===== Team (edit here) ===== */
const TEAM = {
  dev: { name: 'Abdul Haseeb', role: 'App & Website Developer', img: 'images/team-developer.jpg', pos: '50% 20%', svc: ['mobile', 'web'],
    bio: 'Builds Flutter mobile apps and responsive websites, so your product and your web presence come from one person.',
    skills: { 'Mobile apps': ['Flutter', 'Dart', 'Firebase', 'REST APIs'], 'Websites': ['HTML & CSS', 'JavaScript', 'Responsive UI', 'Performance'] },
    tools: ['Android Studio', 'VS Code', 'Figma', 'GitHub'],
    exp: ['3+ years in mobile development', 'Apps with login, push notifications and live data', 'Responsive business and portfolio websites'] },
  video: { name: 'Haris', role: 'Video Editor', img: 'images/team-video-editor.jpg', pos: '50% 24%', svc: ['video'],
    bio: 'Turns raw footage into clean, well-paced videos for promos, social media and brand stories.',
    skills: { 'Editing': ['Promo and short-form edits', 'Color grading', 'Sound design', 'Motion graphics'] },
    tools: ['Premiere Pro', 'After Effects'],
    exp: ['Promo reels and social media cuts', 'Color correction and audio cleanup', 'Motion titles and transitions'] },
  design: { name: 'Naveed Sarwar', role: 'Graphic Designer', img: 'images/team-graphic-designer.jpg', pos: '50% 18%', svc: ['design'],
    bio: 'Designs logos, social media graphics and print material that keep your brand consistent everywhere.',
    skills: { 'Design': ['Logo and brand identity', 'Social media graphics', 'Print layouts', 'Typography'] },
    tools: ['Photoshop', 'Illustrator', 'Figma'],
    exp: ['Brand identity kits', 'Social media and ad creatives', 'Flyers, banners and print files'] }
};
const SERVICES = [
  { id: 'mobile', title: 'Mobile App Development', owner: 'dev', icon: 'fa-mobile-screen', text: 'Flutter apps for Android and iOS with secure login, real-time data and clean interfaces.' },
  { id: 'web', title: 'Website Development', owner: 'dev', icon: 'fa-code', text: 'Fast, responsive websites and web apps built to load quickly on every device.' },
  { id: 'video', title: 'Video Editing', owner: 'video', icon: 'fa-film', text: 'Promos, reels and brand videos with color grading, sound and motion graphics.' },
  { id: 'design', title: 'Graphic Design', owner: 'design', icon: 'fa-pen-nib', text: 'Logos, social media graphics and print design with a consistent brand look.' }
];
const LABEL = { mobile: 'Mobile Apps', web: 'Websites', video: 'Video Editing', design: 'Graphic Design' };
const SVC = Object.fromEntries(SERVICES.map(s => [s.id, s]));
const OWNER = { mobile: 'dev', web: 'dev', video: 'video', design: 'design' };

/* Used only if Supabase / backend cannot be reached, so the site never looks empty. */
const FALLBACK_PROJECTS = [
  {
    "id": "p-dev-1",
    "cat": "mobile",
    "title": "Flutter E-Commerce App",
    "desc": "High-performance shopping app with secure authentication, category browsing, cart management, and order tracking.",
    "tags": [
      "Flutter",
      "Dart",
      "E-Commerce",
      "REST API"
    ],
    "img": "projects/app developer & web developer/ecommerce app.jpeg",
    "images": [
      "projects/app developer & web developer/ecommerce app.jpeg"
    ],
    "video": "",
    "featured": true,
    "sample": false,
    "sort_order": 1
  },
  {
    "id": "p-dev-2",
    "cat": "web",
    "title": "Barcelona Taxi Transfer",
    "desc": "Comprehensive airport transfer and city taxi booking platform with interactive fleet showcase and instant reservation.",
    "tags": [
      "Next.js",
      "Web Development",
      "Booking System",
      "Responsive"
    ],
    "img": "projects/app developer & web developer/Barcelona Taxi Transfer 1.png",
    "images": [
      "projects/app developer & web developer/Barcelona Taxi Transfer 1.png",
      "projects/app developer & web developer/Barcelona taxi transfer 2.png",
      "projects/app developer & web developer/Barcelona Taxi Transfer 3.png"
    ],
    "video": "",
    "featured": true,
    "sample": false,
    "sort_order": 2
  },
  {
    "id": "p-dev-3",
    "cat": "mobile",
    "title": "College Alert System",
    "desc": "Campus notification and emergency communication platform providing real-time alerts and notices to students and faculty.",
    "tags": [
      "Flutter",
      "Firebase",
      "Push Notifications",
      "Mobile App"
    ],
    "img": "projects/app developer & web developer/collage alert app.jpeg",
    "images": [
      "projects/app developer & web developer/collage alert app.jpeg",
      "projects/app developer & web developer/collage alert app 2.jpeg"
    ],
    "video": "",
    "featured": true,
    "sample": false,
    "sort_order": 3
  },
  {
    "id": "p-dev-4",
    "cat": "web",
    "title": "Five Guys Kitchen Website",
    "desc": "Interactive restaurant branding and digital menu portal featuring dynamic food showcases and location information.",
    "tags": [
      "Web Design",
      "UI/UX",
      "JavaScript",
      "Menu Showcase"
    ],
    "img": "projects/app developer & web developer/five guys 1.jpeg",
    "images": [
      "projects/app developer & web developer/five guys 1.jpeg",
      "projects/app developer & web developer/five guys 2.jpeg",
      "projects/app developer & web developer/five guys 3.jpeg"
    ],
    "video": "projects/app developer & web developer/five guys video.mp4",
    "featured": false,
    "sample": false,
    "sort_order": 4
  },
  {
    "id": "p-dev-5",
    "cat": "mobile",
    "title": "Digital Art Gallery App",
    "desc": "Curated virtual art gallery application connecting independent digital artists with art collectors worldwide.",
    "tags": [
      "Flutter",
      "UI/UX",
      "Mobile App",
      "Art Showcase"
    ],
    "img": "projects/app developer & web developer/art gallery 1.jpeg",
    "images": [
      "projects/app developer & web developer/art gallery 1.jpeg",
      "projects/app developer & web developer/art gallery 2.jpeg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 5
  },
  {
    "id": "p-dev-6",
    "cat": "mobile",
    "title": "Global Time Zone Pro",
    "desc": "Utility application featuring interactive world clock, timezone conversion, meeting planner, and offline search.",
    "tags": [
      "Flutter",
      "Mobile",
      "Timezone",
      "Utility"
    ],
    "img": "projects/app developer & web developer/time zone 1.jpeg",
    "images": [
      "projects/app developer & web developer/time zone 1.jpeg",
      "projects/app developer & web developer/time zone 2.jpeg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 6
  },
  {
    "id": "p-dev-7",
    "cat": "mobile",
    "title": "NDSA Community App",
    "desc": "Community mobile platform with member directory, announcement feeds, event registration, and group chat.",
    "tags": [
      "Mobile App",
      "Android",
      "Community",
      "Cross-Platform"
    ],
    "img": "projects/app developer & web developer/ndsa app.jpeg",
    "images": [
      "projects/app developer & web developer/ndsa app.jpeg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 7
  },
  {
    "id": "p-vid-1",
    "cat": "video",
    "title": "Commercial Product Reel",
    "desc": "Cinematic promotional commercial edit highlighting product features, sound design, and motion titles.",
    "tags": [
      "Premiere Pro",
      "Commercial",
      "Sound Design",
      "Color Grading"
    ],
    "img": "",
    "images": [],
    "video": "projects/video editor/vid4.mp4",
    "featured": true,
    "sample": false,
    "sort_order": 10
  },
  {
    "id": "p-vid-2",
    "cat": "video",
    "title": "Fast-Paced Promo Reel",
    "desc": "High-energy studio showcase featuring dynamic motion transitions, rhythmic cuts, and modern aesthetic styling.",
    "tags": [
      "After Effects",
      "Transitions",
      "Fast Cut",
      "Sound Design"
    ],
    "img": "",
    "images": [],
    "video": "projects/video editor/vid6.mp4",
    "featured": true,
    "sample": false,
    "sort_order": 11
  },
  {
    "id": "p-vid-3",
    "cat": "video",
    "title": "Motion Graphics & Visual Effects",
    "desc": "Creative motion edit combining stylized visual effects, synchronized audio beats, and title typography.",
    "tags": [
      "After Effects",
      "VFX",
      "Motion Graphics",
      "Visuals"
    ],
    "img": "",
    "images": [],
    "video": "projects/video editor/vid2.mp4",
    "featured": true,
    "sample": false,
    "sort_order": 12
  },
  {
    "id": "p-vid-4",
    "cat": "video",
    "title": "Cinematic Visual Narrative",
    "desc": "Cinematic story-driven edit with atmospheric sound design, delicate color grading, and pacing control.",
    "tags": [
      "Cinematic",
      "Color Grading",
      "Storytelling"
    ],
    "img": "",
    "images": [],
    "video": "projects/video editor/vid 1.mp4",
    "featured": false,
    "sample": false,
    "sort_order": 13
  },
  {
    "id": "p-vid-5",
    "cat": "video",
    "title": "Documentary Feature Cut",
    "desc": "Documentary-style sequence with ambient soundscapes, archival footage integration, and narrative voiceover.",
    "tags": [
      "Documentary",
      "Narrative",
      "Audio Mastering"
    ],
    "img": "",
    "images": [],
    "video": "projects/video editor/vid3.mp4",
    "featured": false,
    "sample": false,
    "sort_order": 14
  },
  {
    "id": "p-vid-6",
    "cat": "video",
    "title": "Social Media Viral Cut",
    "desc": "Vertical high-retention video edit optimized for TikTok, Instagram Reels, and YouTube Shorts algorithms.",
    "tags": [
      "Shorts",
      "Reels",
      "Retention Cut"
    ],
    "img": "",
    "images": [],
    "video": "projects/video editor/vid5.mp4",
    "featured": false,
    "sample": false,
    "sort_order": 15
  },
  {
    "id": "p-des-1",
    "cat": "design",
    "title": "City Billboard Campaign",
    "desc": "Large format outdoor billboard banner designed for highway visibility with bold typography and high-contrast color scheme.",
    "tags": [
      "Billboard",
      "Outdoor Advertising",
      "Print Design"
    ],
    "img": "projects/graphic designer/billboards/bil1.jpg",
    "images": [
      "projects/graphic designer/billboards/bil1.jpg",
      "projects/graphic designer/billboards/bil2.jpg",
      "projects/graphic designer/billboards/bil3.jpg",
      "projects/graphic designer/billboards/bil4.jpg",
      "projects/graphic designer/billboards/bil5.jpg",
      "projects/graphic designer/billboards/bil6.jpg",
      "projects/graphic designer/billboards/bil7.jpg",
      "projects/graphic designer/billboards/bil8.jpg",
      "projects/graphic designer/billboards/bil9.jpg",
      "projects/graphic designer/billboards/bil10.jpg",
      "projects/graphic designer/billboards/bil12.jpg",
      "projects/graphic designer/billboards/bil14.jpg",
      "projects/graphic designer/billboards/bil15.jpg",
      "projects/graphic designer/billboards/bil16.jpg",
      "projects/graphic designer/billboards/bil17.jpg",
      "projects/graphic designer/billboards/bil18.jpg"
    ],
    "video": "",
    "featured": true,
    "sample": false,
    "sort_order": 20
  },
  {
    "id": "p-des-2",
    "cat": "design",
    "title": "Fine Dining Restaurant Menu",
    "desc": "Elegant restaurant menu cards with structured section layouts, appetite appeal, and refined editorial typography.",
    "tags": [
      "Menu Card",
      "Restaurant",
      "Editorial Design"
    ],
    "img": "projects/graphic designer/menu-cards/menu1.jpg",
    "images": [
      "projects/graphic designer/menu-cards/menu1.jpg",
      "projects/graphic designer/menu-cards/menu2.jpg",
      "projects/graphic designer/menu-cards/menu3.jpg",
      "projects/graphic designer/menu-cards/menu4.jpg"
    ],
    "video": "",
    "featured": true,
    "sample": false,
    "sort_order": 21
  },
  {
    "id": "p-des-3",
    "cat": "design",
    "title": "Executive Business Card Suite",
    "desc": "Minimalist double-sided corporate business card concepts prepared with CMYK print-ready vector specifications.",
    "tags": [
      "Business Cards",
      "Corporate Identity",
      "Stationery"
    ],
    "img": "projects/graphic designer/business-cards/bus1.jpg",
    "images": [
      "projects/graphic designer/business-cards/bus1.jpg",
      "projects/graphic designer/business-cards/bus2.jpg",
      "projects/graphic designer/business-cards/bus3.jpg",
      "projects/graphic designer/business-cards/bus4.jpg",
      "projects/graphic designer/business-cards/bus5.jpg",
      "projects/graphic designer/business-cards/bus6.jpg",
      "projects/graphic designer/business-cards/bus7.jpg"
    ],
    "video": "",
    "featured": true,
    "sample": false,
    "sort_order": 22
  },
  {
    "id": "p-des-brochures",
    "cat": "design",
    "title": "Corporate Tri-Fold Brochure",
    "desc": "Professional 6-panel tri-fold brochure with infographics, company profiles, and service summaries.",
    "tags": [
      "Brochure",
      "Tri-Fold",
      "Corporate Print",
      "InDesign"
    ],
    "img": "projects/graphic designer/brochures/br1.jpg",
    "images": [
      "projects/graphic designer/brochures/br1.jpg",
      "projects/graphic designer/brochures/br2.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 23
  },
  {
    "id": "p-des-social",
    "cat": "design",
    "title": "Social Media Promotion Creatives",
    "desc": "High-converting social media promotional creatives and advertisements crafted for digital feeds.",
    "tags": [
      "Social Media",
      "Facebook",
      "Ad Creative",
      "Instagram"
    ],
    "img": "projects/graphic designer/facebook-posts/facebook1.jpg",
    "images": [
      "projects/graphic designer/facebook-posts/facebook1.jpg",
      "projects/graphic designer/facebook-posts/facebook2.jpg",
      "projects/graphic designer/facebook-posts/facebook4.jpg",
      "projects/graphic designer/facebook-posts/facebook5.jpg",
      "projects/graphic designer/facebook-posts/facebook6.png",
      "projects/graphic designer/facebook-posts/facebook7.jpg",
      "projects/graphic designer/facebook-posts/facebook8.jpg",
      "projects/graphic designer/facebook-posts/facebook9.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 24
  },
  {
    "id": "p-des-standies",
    "cat": "design",
    "title": "Event Roll-Up Standee Banners",
    "desc": "Vertical 33x80 inch roll-up display banners engineered for exhibitions, trade shows, and conferences.",
    "tags": [
      "Standee",
      "Roll-Up Banner",
      "Exhibition",
      "Event Branding"
    ],
    "img": "projects/graphic designer/standies/sta1.jpg",
    "images": [
      "projects/graphic designer/standies/sta1.jpg",
      "projects/graphic designer/standies/sta2.jpg",
      "projects/graphic designer/standies/sta3.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 25
  },
  {
    "id": "p-des-bil3",
    "cat": "design",
    "title": "Commercial Landmark Billboard",
    "desc": "Vibrant outdoor hoarding banner optimized for maximum brand recall across urban transit hubs.",
    "tags": [
      "Billboard",
      "Outdoor",
      "Vector"
    ],
    "img": "projects/graphic designer/billboards/bil3.jpg",
    "images": [
      "projects/graphic designer/billboards/bil3.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 26
  },
  {
    "id": "p-des-bil5",
    "cat": "design",
    "title": "Retail Launch Billboard Banner",
    "desc": "Promotional outdoor banner announcing nationwide product launch with vibrant creative assets.",
    "tags": [
      "Billboard",
      "Retail",
      "Launch"
    ],
    "img": "projects/graphic designer/billboards/bil5.jpg",
    "images": [
      "projects/graphic designer/billboards/bil5.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 27
  },
  {
    "id": "p-des-bil7",
    "cat": "design",
    "title": "Urban Center Outdoor Display",
    "desc": "Premium outdoor hoarding concept blending corporate brand aesthetics with vibrant imagery.",
    "tags": [
      "Billboard",
      "Urban",
      "Branding"
    ],
    "img": "projects/graphic designer/billboards/bil7.jpg",
    "images": [
      "projects/graphic designer/billboards/bil7.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 28
  },
  {
    "id": "p-des-bil10",
    "cat": "design",
    "title": "Downtown Spectacular Billboard",
    "desc": "Large-scale illuminated billboard display for city-center commercial plazas.",
    "tags": [
      "Billboard",
      "Urban",
      "Print"
    ],
    "img": "projects/graphic designer/billboards/bil10.jpg",
    "images": [
      "projects/graphic designer/billboards/bil10.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 29
  },
  {
    "id": "p-des-bil15",
    "cat": "design",
    "title": "Airport Road Billboard Banner",
    "desc": "Sleek executive billboard advertisement installed along international airport access roads.",
    "tags": [
      "Billboard",
      "Executive",
      "Outdoor"
    ],
    "img": "projects/graphic designer/billboards/bil15.jpg",
    "images": [
      "projects/graphic designer/billboards/bil15.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 30
  },
  {
    "id": "p-des-bus4",
    "cat": "design",
    "title": "Dark Luxury Business Card",
    "desc": "Dark theme executive business card with premium gold foil accents and tactile texture mockup.",
    "tags": [
      "Business Cards",
      "Luxury",
      "Dark UI"
    ],
    "img": "projects/graphic designer/business-cards/bus4.jpg",
    "images": [
      "projects/graphic designer/business-cards/bus4.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 31
  },
  {
    "id": "p-des-bus5",
    "cat": "design",
    "title": "Modern Tech Business Card",
    "desc": "Clean tech startup business card featuring QR code integration and minimalist card architecture.",
    "tags": [
      "Business Cards",
      "Tech",
      "Startup"
    ],
    "img": "projects/graphic designer/business-cards/bus5.jpg",
    "images": [
      "projects/graphic designer/business-cards/bus5.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 32
  },
  {
    "id": "p-des-menu2",
    "cat": "design",
    "title": "Bistro & Cafe Menu Design",
    "desc": "Charming modern cafe menu layout highlighting specialty coffees, pastries, and lunch specials.",
    "tags": [
      "Menu Card",
      "Bistro",
      "Typography"
    ],
    "img": "projects/graphic designer/menu-cards/menu2.jpg",
    "images": [
      "projects/graphic designer/menu-cards/menu2.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 33
  },
  {
    "id": "p-des-fb5",
    "cat": "design",
    "title": "Seasonal Sale Creative 5",
    "desc": "Promotional discount banner with vivid contrast, sale typography, and urgency triggers.",
    "tags": [
      "Social Media",
      "Sale Banner",
      "Digital Ad"
    ],
    "img": "projects/graphic designer/facebook-posts/facebook5.jpg",
    "images": [
      "projects/graphic designer/facebook-posts/facebook5.jpg"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 34
  },
  {
    "id": "p-des-fb6",
    "cat": "design",
    "title": "Corporate Announcement Creative 6",
    "desc": "Official company event and product release graphic with structured brand color themes.",
    "tags": [
      "Social Media",
      "Branding",
      "Corporate"
    ],
    "img": "projects/graphic designer/facebook-posts/facebook6.png",
    "images": [
      "projects/graphic designer/facebook-posts/facebook6.png"
    ],
    "video": "",
    "featured": false,
    "sample": false,
    "sort_order": 35
  }
];
const FALLBACK_CLIENTS = [
  { name: 'Barcelona Taxi Transfer', logo: 'images/logos/barcelona-taxi-transfer.png' },
  { name: 'Five Guys Kitchen', logo: 'images/logos/five-guys-kitchen.png' },
  { name: 'My Car Wash', logo: 'images/logos/my-car-wash.png' }
];

const ph = (id, cls = '') => `<img ${cls} src="${TEAM[id].img}" alt="${esc(TEAM[id].name)}, ${esc(TEAM[id].role)}" style="object-position:${TEAM[id].pos}" loading="lazy">`;
const normProject = p => {
  let images = [];
  if (Array.isArray(p.images) && p.images.length) {
    images = p.images.map(asset);
  } else if (p.image || p.img) {
    images = [asset(p.image || p.img)];
  }
  return {
    id: p.id,
    cat: LABEL[p.cat] ? p.cat : 'mobile',
    title: p.title,
    desc: p.desc || '',
    tags: p.tags || [],
    img: images[0] || '',
    images: images,
    video: asset(p.video),
    featured: !!p.featured,
    sample: !!p.sample
  };
};

function projectCard(p, i, animate) {
  const o = OWNER[p.cat], t = TEAM[o];
  let media = '';
  if (p.video) {
    media = `<video src="${esc(p.video)}#t=0.5" autoplay muted loop playsinline preload="auto"></video>`;
  } else if (p.images && p.images.length > 1) {
    media = `<div class="th-slider" tabindex="0" role="region" aria-label="Images for ${esc(p.title)}">` +
      p.images.map(img => `<div class="th-slide"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy"></div>`).join('') +
      `</div>
      <button class="th-nav-btn th-nav-prev" type="button" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>
      <button class="th-nav-btn th-nav-next" type="button" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>
      <div class="th-dots">${p.images.map((_, idx) => `<span class="th-dot${idx === 0 ? ' active' : ''}"></span>`).join('')}</div>
      <span class="th-count"><i class="fa-solid fa-images"></i> 1/${p.images.length}</span>`;
  } else if (p.img) {
    media = `<img src="${esc(p.img)}" alt="${esc(p.title)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'fb',innerHTML:'<i class=&quot;fa-solid ${SVC[p.cat].icon}&quot;></i>'}))">`;
  } else {
    media = `<div class="fb"><i class="fa-solid ${SVC[p.cat].icon}"></i></div>`;
  }

  const anim = animate ? ` data-anim="${['left', 'up', 'right'][i % 3]}" data-d="${((i % 3) * .1).toFixed(2)}"` : '';
  return `<article class="card proj" data-c="${p.cat}"${anim}><div class="th"><span class="chip g">${LABEL[p.cat]}${p.sample ? ' (sample)' : ''}</span>${media}</div>
    <div class="pb"><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p><div class="chips">${p.tags.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
    <div class="by">${ph(o)}<div><b>${esc(t.name)}</b><span>${esc(t.role)}</span></div></div></div></article>`;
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

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        goTo(index - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        goTo(index + 1);
      });
    }

    dots.forEach((dot, dIdx) => {
      dot.style.cursor = 'pointer';
      dot.style.pointerEvents = 'auto';
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        goTo(dIdx);
      });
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
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const diffX = endX - startX;
      const diffY = endY - startY;
      const duration = Date.now() - startTime;
      if (Math.abs(diffX) > 30 && Math.abs(diffX) > Math.abs(diffY) && duration < 600) {
        if (diffX < 0) {
          goTo(index + 1);
        } else {
          goTo(index - 1);
        }
      }
    }, { passive: true });

    let isDown = false, mouseStartX = 0, scrollLeft = 0;
    slider.addEventListener('mousedown', (e) => {
      isDown = true;
      slider.classList.add('dragging');
      mouseStartX = e.pageX - slider.offsetLeft;
      scrollLeft = slider.scrollLeft;
    });
    slider.addEventListener('mouseleave', () => {
      isDown = false;
      slider.classList.remove('dragging');
    });
    slider.addEventListener('mouseup', () => {
      isDown = false;
      slider.classList.remove('dragging');
    });
    slider.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - slider.offsetLeft;
      const walk = (x - mouseStartX) * 1.5;
      slider.scrollLeft = scrollLeft - walk;
    });
  });
}

function playVideos(root = document) {
  root.querySelectorAll('#grid video').forEach(v => {
    v.muted = true;
    v.loop = true;
    v.setAttribute('autoplay', '');
    v.setAttribute('playsinline', '');
    v.play().catch(() => {});
  });
}

const emptyMsg = t => `<p class="empty">${t}</p>`;
window.SL = { esc, asset, api, TEAM, SERVICES, LABEL, SVC, OWNER, FALLBACK_PROJECTS, FALLBACK_CLIENTS, ph, normProject, projectCard, emptyMsg, initSliders, playVideos };
})();
