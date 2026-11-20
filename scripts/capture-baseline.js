const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = path.resolve(__dirname, '..', 'softlink', 'frontend');
const OUT_DIR = path.resolve(__dirname, '..', 'screenshots', 'baseline');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4'
};

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  let filePath = path.join(FRONTEND_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const PORT = 4173;

const mockData = {
  projects: [
    { id: '1', cat: 'mobile', title: 'Flutter E-Commerce', desc: 'Shopping app with secure login, product browsing, cart and order tracking.', tags: ['Flutter', 'Dart', 'REST API'], featured: true, sample: false, createdAt: '2026-01-01' },
    { id: '2', cat: 'mobile', title: 'Flutter Collage Alert', desc: 'Real-time college announcements, events and alerts for students and faculty.', tags: ['Flutter', 'Firebase'], featured: true, sample: false, createdAt: '2026-01-02' },
    { id: '3', cat: 'web', title: 'Business Website', desc: 'Responsive multi-page company site with a working contact form.', tags: ['HTML', 'CSS', 'JavaScript'], featured: true, sample: true, createdAt: '2026-01-03' },
    { id: '4', cat: 'video', title: 'Promo Reel', desc: 'Fast-paced promo edit with color grading and sound design.', tags: ['Premiere Pro', 'After Effects'], video: 'video-editing-demo.mp4', featured: true, sample: false, createdAt: '2026-01-04' },
    { id: '5', cat: 'design', title: 'Brand Identity Kit', desc: 'Logo, color palette and social media templates.', tags: ['Illustrator', 'Photoshop'], featured: true, sample: true, createdAt: '2026-01-05' }
  ],
  clients: [
    { id: 'c1', name: 'Barcelona Taxi Transfer', logo: 'images/logos/barcelona-taxi-transfer.png' },
    { id: 'c2', name: 'Five Guys Kitchen', logo: 'images/logos/five-guys-kitchen.png' },
    { id: 'c3', name: 'My Car Wash', logo: 'images/logos/my-car-wash.png' }
  ],
  reviews: [
    { id: 'r1', name: 'Sarah Jenkins', company: 'Apex Retail', rating: 5, text: 'The SOFTLINK team delivered our mobile app on time and on budget. Exceptional communication.', createdAt: '2026-02-01' }
  ],
  summary: {
    unreadChats: 1,
    newInquiries: 2,
    pendingReviews: 1,
    projects: 5,
    clients: 3,
    activeOrders: 2
  },
  earnings: {
    confirmedValue: 12500,
    received: 8500,
    outstanding: 4000,
    thisMonth: 3200,
    confirmedCount: 3,
    byMonth: [
      { month: '2026-06', amount: 1500 },
      { month: '2026-07', amount: 1200 },
      { month: '2026-08', amount: 1800 },
      { month: '2026-09', amount: 800 },
      { month: '2026-10', amount: 2000 },
      { month: '2026-11', amount: 3200 }
    ],
    byService: {
      web: { value: 6500, received: 4500, count: 2 },
      mobile: { value: 6000, received: 4000, count: 1 }
    }
  },
  inquiries: [
    { id: 'INQ-20261120-A1B2', name: 'Michael Brown', email: 'michael@example.com', phone: '+1 555-0199', location: 'New York, USA', message: 'Looking for a custom Flutter app with booking system.', status: 'new', notes: '', source: { page: '/index.html', referrer: 'direct' }, createdAt: '2026-11-20T10:00:00Z' }
  ],
  orders: [
    { id: 'o1', clientName: 'Apex Retail', clientEmail: 'sarah@apex.com', title: 'E-commerce Mobile App', service: 'mobile', status: 'in_progress', total: 6000, startDate: '2026-11-01', dueDate: '2026-12-15', notes: 'Phase 1 MVP', payments: [{ id: 'p1', amount: 3000, date: '2026-11-01', note: 'Advance deposit' }] }
  ],
  chats: [
    { id: 'ch1', name: 'Alex Cooper', email: 'alex@startup.io', status: 'open', lastAt: '2026-11-20T12:00:00Z', unread: 1, messages: [{ n: 1, from: 'client', text: 'Hi! Can you do both web and mobile?', at: '2026-11-20T12:00:00Z' }] }
  ]
};

async function main() {
  await new Promise(r => server.listen(PORT, r));
  console.log('Static server listening on port ' + PORT);

  const browser = await chromium.launch();
  const context = await browser.newContext();

  const viewports = [
    { width: 1440, height: 900, name: '1440' },
    { width: 1024, height: 768, name: '1024' },
    { width: 768, height: 1024, name: '768' },
    { width: 390, height: 844, name: '390' }
  ];

  for (const vp of viewports) {
    console.log(`Capturing viewport ${vp.name}...`);
    const page = await context.newPage();
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // Mock API
    await page.route('**/api/**', async route => {
      const u = route.request().url();
      if (u.includes('/api/projects')) return route.fulfill({ json: mockData.projects });
      if (u.includes('/api/clients')) return route.fulfill({ json: mockData.clients });
      if (u.includes('/api/reviews')) return route.fulfill({ json: mockData.reviews });
      if (u.includes('/api/admin/summary')) return route.fulfill({ json: mockData.summary });
      if (u.includes('/api/admin/earnings')) return route.fulfill({ json: mockData.earnings });
      if (u.includes('/api/admin/inquiries')) return route.fulfill({ json: mockData.inquiries });
      if (u.includes('/api/admin/orders')) return route.fulfill({ json: mockData.orders });
      if (u.includes('/api/admin/chats/ch1')) return route.fulfill({ json: mockData.chats[0] });
      if (u.includes('/api/admin/chats')) return route.fulfill({ json: mockData.chats });
      if (u.includes('/api/admin/projects')) return route.fulfill({ json: mockData.projects });
      if (u.includes('/api/admin/clients')) return route.fulfill({ json: mockData.clients });
      if (u.includes('/api/admin/reviews')) return route.fulfill({ json: mockData.reviews });
      return route.fulfill({ json: {} });
    });

    // 1. Home page
    await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(OUT_DIR, `home_${vp.name}.png`), fullPage: true });

    // 2. Projects page
    await page.goto(`http://127.0.0.1:${PORT}/projects.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT_DIR, `projects_${vp.name}.png`), fullPage: true });

    // 3. Admin Login page
    await page.goto(`http://127.0.0.1:${PORT}/admin/login.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT_DIR, `admin_login_${vp.name}.png`) });

    // 4. Admin Dashboard & all tabs
    // Inject admin session
    await page.evaluate(() => sessionStorage.setItem('sl_admin', 'baseline_token'));
    
    const tabs = ['dashboard', 'chats', 'inquiries', 'projects', 'clients', 'orders', 'earnings', 'reviews', 'settings'];
    for (const tab of tabs) {
      await page.goto(`http://127.0.0.1:${PORT}/admin/index.html#${tab}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(OUT_DIR, `admin_tab_${tab}_${vp.name}.png`) });
    }

    await page.close();
  }

  await browser.close();
  server.close();
  console.log('All baseline screenshots captured successfully!');
}

main().catch(err => {
  console.error('Error taking screenshots:', err);
  process.exit(1);
});
