const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = path.resolve(__dirname, '..', 'frontend');
const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4'
};

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  let filePath = path.join(FRONTEND_DIR, decodeURIComponent(urlPath === '/' ? 'index.html' : urlPath));
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(4201, async () => {
  try {
    const browser = await chromium.launch();
    const context = await browser.newContext();

    // Block non-essential external fonts so page loads instantly
    await context.route('**/{google*,fonts*}', route => route.abort());

    const page = await context.newPage();

    // 1. Check Homepage
    await page.goto('http://127.0.0.1:4201/index.html');
    await page.waitForSelector('#grid .proj', { timeout: 8000 });
    const homeCards = await page.$$eval('#grid .proj', el => el.map(e => ({
      title: e.querySelector('h3')?.textContent,
      cat: e.dataset.c,
      hasImg: !!e.querySelector('img'),
      hasVideo: !!e.querySelector('video')
    })));
    console.log('Homepage Rendered Projects Count:', homeCards.length);
    homeCards.forEach((c, i) => console.log('Home #' + (i + 1), c.cat, '->', c.title, c.hasImg ? '(img)' : (c.hasVideo ? '(video)' : '(none)')));

    // 2. Check Projects.html (newpage)
    await page.goto('http://127.0.0.1:4201/projects.html');
    await page.waitForSelector('#grid .proj', { timeout: 8000 });
    const catalogCount = await page.$$eval('#grid .proj', el => el.length);
    console.log('\nProjects.html (newpage) Total Rendered Cards:', catalogCount);

    // Click 'Websites' filter
    await page.click('#filters button[data-f="web"]');
    await page.waitForTimeout(200);
    const webCount = await page.$$eval('#grid .proj', el => el.length);
    console.log('Websites Filter Count:', webCount);

    // Click 'Mobile' filter
    await page.click('#filters button[data-f="mobile"]');
    await page.waitForTimeout(200);
    const mobileCount = await page.$$eval('#grid .proj', el => el.length);
    console.log('Mobile Filter Count:', mobileCount);

    // Click 'Video' filter
    await page.click('#filters button[data-f="video"]');
    await page.waitForTimeout(200);
    const videoCount = await page.$$eval('#grid .proj', el => el.length);
    console.log('Video Filter Count:', videoCount);

    // Click 'Design' filter
    await page.click('#filters button[data-f="design"]');
    await page.waitForTimeout(200);
    const designCount = await page.$$eval('#grid .proj', el => el.length);
    console.log('Design Filter Count:', designCount);

    await browser.close();
  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    server.close();
  }
});
