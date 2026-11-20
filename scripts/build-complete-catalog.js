/**
 * scripts/build-complete-catalog.js
 * Builds the complete project catalog:
 * - REMOVES Creative Studio Showreel / video-editing-demo.mp4
 * - Features vid4, vid6, and vid2 for Video Editor
 * - Adds multi-image arrays (images: [...]) for swipe/slide left-to-right
 * - Continuous autoplay on all video cards
 */

const fs = require('fs');
const path = require('path');

const projects = [
  // ==========================================
  // ABDUL HASEEB (App & Web Developer)
  // Exactly 3 Featured on homepage
  // ==========================================
  {
    id: 'p-dev-1',
    cat: 'mobile',
    title: 'Flutter E-Commerce App',
    desc: 'High-performance shopping app with secure authentication, category browsing, cart management, and order tracking.',
    tags: ['Flutter', 'Dart', 'E-Commerce', 'REST API'],
    img: 'projects/app developer & web developer/ecommerce app.jpeg',
    images: ['projects/app developer & web developer/ecommerce app.jpeg'],
    video: '',
    featured: true, // FEATURED #1 for Abdul Haseeb
    sample: false,
    sort_order: 1
  },
  {
    id: 'p-dev-2',
    cat: 'web',
    title: 'Barcelona Taxi Transfer',
    desc: 'Comprehensive airport transfer and city taxi booking platform with interactive fleet showcase and instant reservation.',
    tags: ['Next.js', 'Web Development', 'Booking System', 'Responsive'],
    img: 'projects/app developer & web developer/Barcelona Taxi Transfer 1.png',
    images: [
      'projects/app developer & web developer/Barcelona Taxi Transfer 1.png',
      'projects/app developer & web developer/Barcelona taxi transfer 2.png',
      'projects/app developer & web developer/Barcelona Taxi Transfer 3.png'
    ],
    video: '',
    featured: true, // FEATURED #2 for Abdul Haseeb
    sample: false,
    sort_order: 2
  },
  {
    id: 'p-dev-3',
    cat: 'mobile',
    title: 'College Alert System',
    desc: 'Campus notification and emergency communication platform providing real-time alerts and notices to students and faculty.',
    tags: ['Flutter', 'Firebase', 'Push Notifications', 'Mobile App'],
    img: 'projects/app developer & web developer/collage alert app.jpeg',
    images: [
      'projects/app developer & web developer/collage alert app.jpeg',
      'projects/app developer & web developer/collage alert app 2.jpeg'
    ],
    video: '',
    featured: true, // FEATURED #3 for Abdul Haseeb
    sample: false,
    sort_order: 3
  },
  {
    id: 'p-dev-4',
    cat: 'web',
    title: 'Five Guys Kitchen Website',
    desc: 'Interactive restaurant branding and digital menu portal featuring dynamic food showcases and location information.',
    tags: ['Web Design', 'UI/UX', 'JavaScript', 'Menu Showcase'],
    img: 'projects/app developer & web developer/five guys 1.jpeg',
    images: [
      'projects/app developer & web developer/five guys 1.jpeg',
      'projects/app developer & web developer/five guys 2.jpeg',
      'projects/app developer & web developer/five guys 3.jpeg'
    ],
    video: 'projects/app developer & web developer/five guys video.mp4',
    featured: false,
    sample: false,
    sort_order: 4
  },
  {
    id: 'p-dev-5',
    cat: 'mobile',
    title: 'Digital Art Gallery App',
    desc: 'Curated virtual art gallery application connecting independent digital artists with art collectors worldwide.',
    tags: ['Flutter', 'UI/UX', 'Mobile App', 'Art Showcase'],
    img: 'projects/app developer & web developer/art gallery 1.jpeg',
    images: [
      'projects/app developer & web developer/art gallery 1.jpeg',
      'projects/app developer & web developer/art gallery 2.jpeg'
    ],
    video: '',
    featured: false,
    sample: false,
    sort_order: 5
  },
  {
    id: 'p-dev-6',
    cat: 'mobile',
    title: 'Global Time Zone Pro',
    desc: 'Utility application featuring interactive world clock, timezone conversion, meeting planner, and offline search.',
    tags: ['Flutter', 'Mobile', 'Timezone', 'Utility'],
    img: 'projects/app developer & web developer/time zone 1.jpeg',
    images: [
      'projects/app developer & web developer/time zone 1.jpeg',
      'projects/app developer & web developer/time zone 2.jpeg'
    ],
    video: '',
    featured: false,
    sample: false,
    sort_order: 6
  },
  {
    id: 'p-dev-7',
    cat: 'mobile',
    title: 'NDSA Community App',
    desc: 'Community mobile platform with member directory, announcement feeds, event registration, and group chat.',
    tags: ['Mobile App', 'Android', 'Community', 'Cross-Platform'],
    img: 'projects/app developer & web developer/ndsa app.jpeg',
    images: ['projects/app developer & web developer/ndsa app.jpeg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 7
  },

  // ==========================================
  // VIDEO EDITOR (Real Videos Only)
  // Exactly 3 Featured on homepage
  // NOTE: Creative Studio Showreel (beer bottle video) REMOVED
  // ==========================================
  {
    id: 'p-vid-1',
    cat: 'video',
    title: 'Commercial Product Reel',
    desc: 'Cinematic promotional commercial edit highlighting product features, sound design, and motion titles.',
    tags: ['Premiere Pro', 'Commercial', 'Sound Design', 'Color Grading'],
    img: '',
    images: [],
    video: 'projects/video editor/vid4.mp4',
    featured: true, // FEATURED #1 for Video Editor
    sample: false,
    sort_order: 10
  },
  {
    id: 'p-vid-2',
    cat: 'video',
    title: 'Fast-Paced Promo Reel',
    desc: 'High-energy studio showcase featuring dynamic motion transitions, rhythmic cuts, and modern aesthetic styling.',
    tags: ['After Effects', 'Transitions', 'Fast Cut', 'Sound Design'],
    img: '',
    images: [],
    video: 'projects/video editor/vid6.mp4',
    featured: true, // FEATURED #2 for Video Editor
    sample: false,
    sort_order: 11
  },
  {
    id: 'p-vid-3',
    cat: 'video',
    title: 'Motion Graphics & Visual Effects',
    desc: 'Creative motion edit combining stylized visual effects, synchronized audio beats, and title typography.',
    tags: ['After Effects', 'VFX', 'Motion Graphics', 'Visuals'],
    img: '',
    images: [],
    video: 'projects/video editor/vid2.mp4',
    featured: true, // FEATURED #3 for Video Editor (Replacing beer bottle video)
    sample: false,
    sort_order: 12
  },
  {
    id: 'p-vid-4',
    cat: 'video',
    title: 'Cinematic Visual Narrative',
    desc: 'Cinematic story-driven edit with atmospheric sound design, delicate color grading, and pacing control.',
    tags: ['Cinematic', 'Color Grading', 'Storytelling'],
    img: '',
    images: [],
    video: 'projects/video editor/vid 1.mp4',
    featured: false,
    sample: false,
    sort_order: 13
  },
  {
    id: 'p-vid-5',
    cat: 'video',
    title: 'Documentary Feature Cut',
    desc: 'Documentary-style sequence with ambient soundscapes, archival footage integration, and narrative voiceover.',
    tags: ['Documentary', 'Narrative', 'Audio Mastering'],
    img: '',
    images: [],
    video: 'projects/video editor/vid3.mp4',
    featured: false,
    sample: false,
    sort_order: 14
  },
  {
    id: 'p-vid-6',
    cat: 'video',
    title: 'Social Media Viral Cut',
    desc: 'Vertical high-retention video edit optimized for TikTok, Instagram Reels, and YouTube Shorts algorithms.',
    tags: ['Shorts', 'Reels', 'Retention Cut'],
    img: '',
    images: [],
    video: 'projects/video editor/vid5.mp4',
    featured: false,
    sample: false,
    sort_order: 15
  },

  // ==========================================
  // GRAPHIC DESIGNER
  // Exactly 3 Featured on homepage
  // Each collection contains all swipeable images
  // ==========================================
  {
    id: 'p-des-1',
    cat: 'design',
    title: 'City Billboard Campaign',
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
    video: '',
    featured: true, // FEATURED #1 for Graphic Designer (16 swipeable billboards!)
    sample: false,
    sort_order: 20
  },
  {
    id: 'p-des-2',
    cat: 'design',
    title: 'Fine Dining Restaurant Menu',
    desc: 'Elegant restaurant menu cards with structured section layouts, appetite appeal, and refined editorial typography.',
    tags: ['Menu Card', 'Restaurant', 'Editorial Design'],
    img: 'projects/graphic designer/menu-cards/menu1.jpg',
    images: [
      'projects/graphic designer/menu-cards/menu1.jpg',
      'projects/graphic designer/menu-cards/menu2.jpg',
      'projects/graphic designer/menu-cards/menu3.jpg',
      'projects/graphic designer/menu-cards/menu4.jpg'
    ],
    video: '',
    featured: true, // FEATURED #2 for Graphic Designer (4 swipeable menus!)
    sample: false,
    sort_order: 21
  },
  {
    id: 'p-des-3',
    cat: 'design',
    title: 'Executive Business Card Suite',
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
    video: '',
    featured: true, // FEATURED #3 for Graphic Designer (7 swipeable cards!)
    sample: false,
    sort_order: 22
  },

  // Additional standalone Graphic Design projects in catalog
  {
    id: 'p-des-brochures',
    cat: 'design',
    title: 'Corporate Tri-Fold Brochure',
    desc: 'Professional 6-panel tri-fold brochure with infographics, company profiles, and service summaries.',
    tags: ['Brochure', 'Tri-Fold', 'Corporate Print', 'InDesign'],
    img: 'projects/graphic designer/brochures/br1.jpg',
    images: [
      'projects/graphic designer/brochures/br1.jpg',
      'projects/graphic designer/brochures/br2.jpg'
    ],
    video: '',
    featured: false,
    sample: false,
    sort_order: 23
  },
  {
    id: 'p-des-social',
    cat: 'design',
    title: 'Social Media Promotion Creatives',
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
    video: '',
    featured: false,
    sample: false,
    sort_order: 24
  },
  {
    id: 'p-des-standies',
    cat: 'design',
    title: 'Event Roll-Up Standee Banners',
    desc: 'Vertical 33x80 inch roll-up display banners engineered for exhibitions, trade shows, and conferences.',
    tags: ['Standee', 'Roll-Up Banner', 'Exhibition', 'Event Branding'],
    img: 'projects/graphic designer/standies/sta1.jpg',
    images: [
      'projects/graphic designer/standies/sta1.jpg',
      'projects/graphic designer/standies/sta2.jpg',
      'projects/graphic designer/standies/sta3.jpg'
    ],
    video: '',
    featured: false,
    sample: false,
    sort_order: 25
  },

  // Individual highlight cards for full catalog browsing
  {
    id: 'p-des-bil3',
    cat: 'design',
    title: 'Commercial Landmark Billboard',
    desc: 'Vibrant outdoor hoarding banner optimized for maximum brand recall across urban transit hubs.',
    tags: ['Billboard', 'Outdoor', 'Vector'],
    img: 'projects/graphic designer/billboards/bil3.jpg',
    images: ['projects/graphic designer/billboards/bil3.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 26
  },
  {
    id: 'p-des-bil5',
    cat: 'design',
    title: 'Retail Launch Billboard Banner',
    desc: 'Promotional outdoor banner announcing nationwide product launch with vibrant creative assets.',
    tags: ['Billboard', 'Retail', 'Launch'],
    img: 'projects/graphic designer/billboards/bil5.jpg',
    images: ['projects/graphic designer/billboards/bil5.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 27
  },
  {
    id: 'p-des-bil7',
    cat: 'design',
    title: 'Urban Center Outdoor Display',
    desc: 'Premium outdoor hoarding concept blending corporate brand aesthetics with vibrant imagery.',
    tags: ['Billboard', 'Urban', 'Branding'],
    img: 'projects/graphic designer/billboards/bil7.jpg',
    images: ['projects/graphic designer/billboards/bil7.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 28
  },
  {
    id: 'p-des-bil10',
    cat: 'design',
    title: 'Downtown Spectacular Billboard',
    desc: 'Large-scale illuminated billboard display for city-center commercial plazas.',
    tags: ['Billboard', 'Urban', 'Print'],
    img: 'projects/graphic designer/billboards/bil10.jpg',
    images: ['projects/graphic designer/billboards/bil10.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 29
  },
  {
    id: 'p-des-bil15',
    cat: 'design',
    title: 'Airport Road Billboard Banner',
    desc: 'Sleek executive billboard advertisement installed along international airport access roads.',
    tags: ['Billboard', 'Executive', 'Outdoor'],
    img: 'projects/graphic designer/billboards/bil15.jpg',
    images: ['projects/graphic designer/billboards/bil15.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 30
  },
  {
    id: 'p-des-bus4',
    cat: 'design',
    title: 'Dark Luxury Business Card',
    desc: 'Dark theme executive business card with premium gold foil accents and tactile texture mockup.',
    tags: ['Business Cards', 'Luxury', 'Dark UI'],
    img: 'projects/graphic designer/business-cards/bus4.jpg',
    images: ['projects/graphic designer/business-cards/bus4.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 31
  },
  {
    id: 'p-des-bus5',
    cat: 'design',
    title: 'Modern Tech Business Card',
    desc: 'Clean tech startup business card featuring QR code integration and minimalist card architecture.',
    tags: ['Business Cards', 'Tech', 'Startup'],
    img: 'projects/graphic designer/business-cards/bus5.jpg',
    images: ['projects/graphic designer/business-cards/bus5.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 32
  },
  {
    id: 'p-des-menu2',
    cat: 'design',
    title: 'Bistro & Cafe Menu Design',
    desc: 'Charming modern cafe menu layout highlighting specialty coffees, pastries, and lunch specials.',
    tags: ['Menu Card', 'Bistro', 'Typography'],
    img: 'projects/graphic designer/menu-cards/menu2.jpg',
    images: ['projects/graphic designer/menu-cards/menu2.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 33
  },
  {
    id: 'p-des-fb5',
    cat: 'design',
    title: 'Seasonal Sale Creative 5',
    desc: 'Promotional discount banner with vivid contrast, sale typography, and urgency triggers.',
    tags: ['Social Media', 'Sale Banner', 'Digital Ad'],
    img: 'projects/graphic designer/facebook-posts/facebook5.jpg',
    images: ['projects/graphic designer/facebook-posts/facebook5.jpg'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 34
  },
  {
    id: 'p-des-fb6',
    cat: 'design',
    title: 'Corporate Announcement Creative 6',
    desc: 'Official company event and product release graphic with structured brand color themes.',
    tags: ['Social Media', 'Branding', 'Corporate'],
    img: 'projects/graphic designer/facebook-posts/facebook6.png',
    images: ['projects/graphic designer/facebook-posts/facebook6.png'],
    video: '',
    featured: false,
    sample: false,
    sort_order: 35
  }
];

console.log('Total projects compiled:', projects.length);
const devFeat = projects.filter(p => (p.cat === 'mobile' || p.cat === 'web') && p.featured);
const vidFeat = projects.filter(p => p.cat === 'video' && p.featured);
const desFeat = projects.filter(p => p.cat === 'design' && p.featured);
console.log('Featured check: dev =', devFeat.length, 'video =', vidFeat.length, 'design =', desFeat.length);
console.log('Video featured titles:', vidFeat.map(v => v.title));

// Write to frontend/shared.js
const sharedJsFile = path.resolve(__dirname, '..', 'frontend', 'shared.js');
let sharedCode = fs.readFileSync(sharedJsFile, 'utf8');
const projectsJson = JSON.stringify(projects, null, 2);
const replaceRegex = /const FALLBACK_PROJECTS = \[[\s\S]*?\];/;
sharedCode = sharedCode.replace(replaceRegex, `const FALLBACK_PROJECTS = ${projectsJson};`);
fs.writeFileSync(sharedJsFile, sharedCode, 'utf8');

// Write to database/seed.sql
const sqlStatements = [
  '-- ==============================================',
  '-- Seed Data for Clients and Complete Projects Portfolio',
  '-- ==============================================\n',
  `INSERT INTO public.clients (name, logo_path, sort_order)
VALUES ('Barcelona Taxi Transfer', 'https://sjixrcplargywolkldwe.supabase.co/storage/v1/object/public/client-logos/d6951a4e792aeda45fe691fa87044369.png', 1)
ON CONFLICT DO NOTHING;\n`,
  `INSERT INTO public.clients (name, logo_path, sort_order)
VALUES ('Five Guys Kitchen', 'https://sjixrcplargywolkldwe.supabase.co/storage/v1/object/public/client-logos/003f516600596f5a2fee7c17a4d33830.png', 2)
ON CONFLICT DO NOTHING;\n`,
  `INSERT INTO public.clients (name, logo_path, sort_order)
VALUES ('My Car Wash', 'https://sjixrcplargywolkldwe.supabase.co/storage/v1/object/public/client-logos/85a96431712579bfb8e275b87ec8c1c3.png', 3)
ON CONFLICT DO NOTHING;\n`
];

for (const p of projects) {
  const tagsSql = "ARRAY[" + p.tags.map(t => "'" + t.replace(/'/g, "''") + "'").join(', ') + "]::text[]";
  const titleSql = p.title.replace(/'/g, "''");
  const descSql = p.desc.replace(/'/g, "''");
  const imgSql = p.img.replace(/'/g, "''");
  const vidSql = (p.video || '').replace(/'/g, "''");
  
  sqlStatements.push(`INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('${p.cat}', '${titleSql}', '${descSql}', ${tagsSql}, '${imgSql}', '${vidSql}', ${p.featured}, ${p.sample}, ${p.sort_order})
ON CONFLICT DO NOTHING;\n`);
}

const seedSqlPath = path.resolve(__dirname, '..', 'database', 'seed.sql');
fs.writeFileSync(seedSqlPath, sqlStatements.join('\n'), 'utf8');

// Update database/schema.sql
const schemaSqlPath = path.resolve(__dirname, '..', 'database', 'schema.sql');
let schemaSql = fs.readFileSync(schemaSqlPath, 'utf8');
const seedMarker = '-- ==============================================\n-- Seed Data for Clients and';
const markerIdx = schemaSql.indexOf(seedMarker);
if (markerIdx !== -1) {
  schemaSql = schemaSql.substring(0, markerIdx) + sqlStatements.join('\n');
} else {
  schemaSql += '\n\n' + sqlStatements.join('\n');
}
fs.writeFileSync(schemaSqlPath, schemaSql, 'utf8');

// Mirror to supabase/migrations
const migrationPath = path.resolve(__dirname, '..', 'supabase', 'migrations', '20261120000000_init.sql');
fs.writeFileSync(migrationPath, schemaSql, 'utf8');

console.log('All files updated successfully!');
