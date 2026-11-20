require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://sjixrcplargywolkldwe.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

async function uploadFile(bucket, localPath) {
  const ext = path.extname(localPath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  const buffer = fs.readFileSync(localPath);
  const sizeMB = buffer.length / (1024 * 1024);

  // Supabase free tier storage object limit is 50MB
  if (sizeMB > 49) {
    console.log(`Skipping upload of ${localPath} (${sizeMB.toFixed(1)}MB > 50MB limit)`);
    return null;
  }

  const filename = `${crypto.randomBytes(16).toString('hex')}${ext}`;
  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${bucket}/${filename}`;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': mime
    },
    body: buffer
  });

  if (!res.ok) {
    console.error(`Failed to upload ${localPath}: ${res.status} ${await res.text()}`);
    return null;
  }

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${filename}`;
  console.log(`Uploaded ${path.basename(localPath)} -> ${publicUrl}`);
  return publicUrl;
}

async function main() {
  console.log('=== Starting asset migration to Supabase Storage ===');

  // 1. Upload client logos
  console.log('\n--- Uploading Client Logos ---');
  const logosDir = path.resolve(__dirname, '..', 'softlink', 'frontend', 'images', 'logos');
  const clientLogos = {};
  if (fs.existsSync(logosDir)) {
    for (const file of fs.readdirSync(logosDir)) {
      const fullPath = path.join(logosDir, file);
      if (fs.statSync(fullPath).isFile()) {
        const url = await uploadFile('client-logos', fullPath);
        if (url) clientLogos[file] = url;
      }
    }
  }

  const clientsData = [
    { name: 'Barcelona Taxi Transfer', logo_path: clientLogos['barcelona-taxi-transfer.png'] || 'images/logos/barcelona-taxi-transfer.png', sort_order: 1 },
    { name: 'Five Guys Kitchen', logo_path: clientLogos['five-guys-kitchen.png'] || 'images/logos/five-guys-kitchen.png', sort_order: 2 },
    { name: 'My Car Wash', logo_path: clientLogos['my-car-wash.png'] || 'images/logos/my-car-wash.png', sort_order: 3 }
  ];

  // 2. Upload project assets from softlink/projects
  console.log('\n--- Uploading Project Media ---');
  const projectsDir = path.resolve(__dirname, '..', 'softlink', 'projects');

  // Also check frontend demo video
  const frontendVideo = path.resolve(__dirname, '..', 'softlink', 'frontend', 'video-editing-demo.mp4');
  let promoVideoUrl = '';
  if (fs.existsSync(frontendVideo)) {
    promoVideoUrl = await uploadFile('project-media', frontendVideo);
  }

  // Developer projects
  const devDir = path.join(projectsDir, 'app developer & web developer');
  const devUploads = {};
  if (fs.existsSync(devDir)) {
    for (const file of fs.readdirSync(devDir)) {
      const fullPath = path.join(devDir, file);
      if (fs.statSync(fullPath).isFile()) {
        const url = await uploadFile('project-media', fullPath);
        if (url) devUploads[file] = url;
      }
    }
  }

  // Graphic designer projects
  const designDir = path.join(projectsDir, 'graphic designer');
  const designUploads = {};
  function walkDesign(dir, sub) {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) {
        walkDesign(p, f);
      } else {
        designUploads[`${sub}/${f}`] = p;
      }
    }
  }
  walkDesign(designDir, 'design');

  const uploadedDesignUrls = {};
  // Upload a curated set of design samples from each category (billboards, brochures, business-cards, facebook-posts, menu-cards, standies)
  for (const [key, filePath] of Object.entries(designUploads)) {
    const url = await uploadFile('project-media', filePath);
    if (url) uploadedDesignUrls[key] = url;
  }

  // Video editor projects
  const videoDir = path.join(projectsDir, 'video editor');
  const videoUploads = {};
  if (fs.existsSync(videoDir)) {
    for (const file of fs.readdirSync(videoDir)) {
      const fullPath = path.join(videoDir, file);
      if (fs.statSync(fullPath).isFile()) {
        const url = await uploadFile('project-media', fullPath);
        if (url) videoUploads[file] = url;
      }
    }
  }

  console.log('\n--- Building Projects Catalog ---');

  // Featured rule: home shows max 3 FEATURED projects per team member
  // dev (mobile + web), video (video), design (design)
  const projectsData = [
    // --- DEVELOPER (MOBILE & WEB) ---
    {
      cat: 'mobile',
      title: 'Flutter E-Commerce App',
      description: 'Shopping app with secure login, product browsing, cart and order tracking.',
      tags: ['Flutter', 'Dart', 'REST API'],
      image_path: devUploads['ecommerce app.jpeg'] || '',
      video_path: '',
      featured: true, // 1st dev featured
      is_sample: false,
      sort_order: 1
    },
    {
      cat: 'web',
      title: 'Barcelona Taxi Transfer',
      description: 'Online booking and fleet showcase platform for Barcelona airport taxi transfers.',
      tags: ['Website', 'Responsive', 'Booking'],
      image_path: devUploads['Barcelona Taxi Transfer 1.png'] || devUploads['Barcelona taxi transfer 2.png'] || '',
      video_path: '',
      featured: true, // 2nd dev featured
      is_sample: false,
      sort_order: 2
    },
    {
      cat: 'mobile',
      title: 'College Alert System',
      description: 'Real-time college announcements, campus events and emergency alerts for students and faculty.',
      tags: ['Flutter', 'Firebase', 'Push Notifications'],
      image_path: devUploads['collage alert app.jpeg'] || devUploads['collage alert app 2.jpeg'] || '',
      video_path: '',
      featured: true, // 3rd dev featured (Dev has max 3 featured!)
      is_sample: false,
      sort_order: 3
    },
    {
      cat: 'web',
      title: 'Five Guys Kitchen Website',
      description: 'Restaurant brand presentation with interactive digital menu and location details.',
      tags: ['Web Design', 'UI/UX', 'JavaScript'],
      image_path: devUploads['five guys 1.jpeg'] || devUploads['five guys 2.jpeg'] || '',
      video_path: devUploads['five guys video.mp4'] || '',
      featured: false,
      is_sample: false,
      sort_order: 4
    },
    {
      cat: 'mobile',
      title: 'Digital Art Gallery App',
      description: 'Mobile community for artists and collectors to showcase and discover curated artwork.',
      tags: ['Flutter', 'Mobile App', 'UI/UX'],
      image_path: devUploads['art gallery 1.jpeg'] || devUploads['art gallery 2.jpeg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 5
    },
    {
      cat: 'mobile',
      title: 'Global Time Zone Pro',
      description: 'Clean time zone converter with offline clock calculations and location search.',
      tags: ['Flutter', 'Mobile', 'Utilities'],
      image_path: devUploads['time zone 1.jpeg'] || devUploads['time zone 2.jpeg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 6
    },
    {
      cat: 'mobile',
      title: 'NDSA Community App',
      description: 'Dedicated community membership application with profiles and updates.',
      tags: ['Mobile App', 'Android', 'iOS'],
      image_path: devUploads['ndsa app.jpeg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 7
    },
    {
      cat: 'web',
      title: 'Business Website Demo',
      description: 'Responsive multi-page company site with a working contact form.',
      tags: ['HTML', 'CSS', 'JavaScript'],
      image_path: '',
      video_path: '',
      featured: false,
      is_sample: true,
      sort_order: 8
    },

    // --- VIDEO EDITOR ---
    {
      cat: 'video',
      title: 'Creative Studio Promo Reel',
      description: 'Fast-paced promo edit with dynamic pacing, color grading and sound design.',
      tags: ['Premiere Pro', 'After Effects', 'Color Grading'],
      image_path: '',
      video_path: promoVideoUrl || 'video-editing-demo.mp4',
      featured: true, // 1st video featured
      is_sample: false,
      sort_order: 9
    },
    {
      cat: 'video',
      title: 'Commercial Product Video',
      description: 'Cinematic promotional commercial edit highlighting product features and brand aesthetics.',
      tags: ['Premiere Pro', 'Sound Design', 'Motion Titles'],
      image_path: '',
      video_path: videoUploads['vid4.mp4'] || '',
      featured: true, // 2nd video featured
      is_sample: false,
      sort_order: 10
    },
    {
      cat: 'video',
      title: 'Short-Form Social Media Edit',
      description: 'Engaging short-form video cut crafted for maximum retention on modern social feeds.',
      tags: ['Shorts', 'Reels', 'Transitions'],
      image_path: '',
      video_path: videoUploads['vid6.mp4'] || '',
      featured: true, // 3rd video featured (Video editor has max 3 featured!)
      is_sample: false,
      sort_order: 11
    },

    // --- GRAPHIC DESIGNER ---
    {
      cat: 'design',
      title: 'City Billboard Campaign',
      description: 'Large format outdoor billboard banner design with bold typography and high-impact layout.',
      tags: ['Illustrator', 'Outdoor Advertising', 'Print'],
      image_path: uploadedDesignUrls['design/bil1.jpg'] || uploadedDesignUrls['design/bil2.jpg'] || '',
      video_path: '',
      featured: true, // 1st design featured
      is_sample: false,
      sort_order: 12
    },
    {
      cat: 'design',
      title: 'Corporate Brand Identity Kit',
      description: 'Logo, color palette, typography guidelines and social media templates for cohesive branding.',
      tags: ['Brand Identity', 'Logo Design', 'Photoshop'],
      image_path: uploadedDesignUrls['design/facebook1.jpg'] || uploadedDesignUrls['design/facebook2.jpg'] || '',
      video_path: '',
      featured: true, // 2nd design featured
      is_sample: true,
      sort_order: 13
    },
    {
      cat: 'design',
      title: 'Premium Restaurant Menu Design',
      description: 'Elegant multi-course menu card layout with balanced typography and appetite appeal.',
      tags: ['Print Design', 'Menu Layout', 'Typography'],
      image_path: uploadedDesignUrls['design/menu1.jpg'] || uploadedDesignUrls['design/menu2.jpg'] || '',
      video_path: '',
      featured: true, // 3rd design featured (Graphic designer has max 3 featured!)
      is_sample: false,
      sort_order: 14
    },
    {
      cat: 'design',
      title: 'Executive Business Card Suite',
      description: 'Minimalist double-sided business card concepts ready for high-grade print finishing.',
      tags: ['Business Cards', 'Stationery', 'Vector'],
      image_path: uploadedDesignUrls['design/bus1.jpg'] || uploadedDesignUrls['design/bus2.jpg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 15
    },
    {
      cat: 'design',
      title: 'Corporate Tri-Fold Brochure',
      description: 'Informative company brochure design with structured section dividers and infographics.',
      tags: ['Brochure', 'Editorial', 'InDesign'],
      image_path: uploadedDesignUrls['design/br1.jpg'] || uploadedDesignUrls['design/br2.jpg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 16
    },
    {
      cat: 'design',
      title: 'Event Standee Roll-Up Banner',
      description: 'Vertical roll-up standee banner layout designed for trade shows and conferences.',
      tags: ['Banner', 'Standee', 'Event Branding'],
      image_path: uploadedDesignUrls['design/sta1.jpg'] || uploadedDesignUrls['design/sta2.jpg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 17
    },
    {
      cat: 'design',
      title: 'Social Media Promotion Creatives',
      description: 'Eye-catching promotional social media posts optimized for digital engagement.',
      tags: ['Social Media', 'Photoshop', 'Digital Ad'],
      image_path: uploadedDesignUrls['design/facebook6.png'] || uploadedDesignUrls['design/facebook5.jpg'] || '',
      video_path: '',
      featured: false,
      is_sample: false,
      sort_order: 18
    }
  ];

  // Generate seed SQL statements
  let sql = '\n-- ==============================================\n';
  sql += '-- Seed Data for Clients and Projects\n';
  sql += '-- ==============================================\n\n';

  for (const c of clientsData) {
    sql += `INSERT INTO public.clients (name, logo_path, sort_order)\n`;
    sql += `VALUES (${escapeSql(c.name)}, ${escapeSql(c.logo_path)}, ${c.sort_order})\n`;
    sql += `ON CONFLICT DO NOTHING;\n\n`;
  }

  for (const p of projectsData) {
    const tagsArray = `ARRAY[${p.tags.map(t => escapeSql(t)).join(', ')}]::text[]`;
    sql += `INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)\n`;
    sql += `VALUES (${escapeSql(p.cat)}, ${escapeSql(p.title)}, ${escapeSql(p.description)}, ${tagsArray}, ${escapeSql(p.image_path)}, ${escapeSql(p.video_path)}, ${p.featured}, ${p.is_sample}, ${p.sort_order})\n`;
    sql += `ON CONFLICT DO NOTHING;\n\n`;
  }

  const seedFile = path.resolve(__dirname, '..', 'database', 'seed.sql');
  fs.writeFileSync(seedFile, sql, 'utf8');
  console.log(`Generated SQL seed file: ${seedFile}`);

  // Also append seed data directly into database/schema.sql and supabase/migrations/20261120000000_init.sql
  fs.appendFileSync(path.resolve(__dirname, '..', 'database', 'schema.sql'), sql, 'utf8');
  fs.appendFileSync(path.resolve(__dirname, '..', 'supabase', 'migrations', '20261120000000_init.sql'), sql, 'utf8');
  console.log('Appended seed data to database/schema.sql and supabase/migrations/20261120000000_init.sql');

  // Try inserting via REST API if tables exist
  try {
    const insClients = await fetch(`${SUPABASE_URL}/rest/v1/clients`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(clientsData)
    });
    console.log(`REST insert clients status: ${insClients.status}`);

    const insProjects = await fetch(`${SUPABASE_URL}/rest/v1/projects`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(projectsData)
    });
    console.log(`REST insert projects status: ${insProjects.status}`);
  } catch (e) {
    console.log('REST insert skipped (tables will be populated by running schema.sql in Supabase SQL editor).');
  }

  console.log('\n=== Asset migration & data seeding completed successfully! ===');
}

function escapeSql(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${String(str).replace(/'/g, "''")}'`;
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
