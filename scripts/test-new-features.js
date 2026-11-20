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

server.listen(4205, async () => {
  let passed = 0, failed = 0;
  const assert = (cond, msg) => {
    if (cond) {
      console.log('  ✓ PASS:', msg);
      passed++;
    } else {
      console.error('  ✗ FAIL:', msg);
      failed++;
    }
  };

  try {
    const browser = await chromium.launch();
    const page = await browser.newPage();

    // Block non-essential external fonts so page loads instantly
    await page.route('**/{google*,fonts*}', route => route.abort());

    console.log('--- 1. Testing Homepage (index.html) ---');
    await page.goto('http://127.0.0.1:4205/index.html');
    await page.waitForSelector('#grid .proj', { timeout: 10000 });

    const homeProjects = await page.$$eval('#grid .proj', cards => cards.map(c => ({
      title: c.querySelector('h3')?.textContent?.trim(),
      cat: c.dataset.c,
      hasVideo: !!c.querySelector('video'),
      videoSrc: c.querySelector('video')?.getAttribute('src'),
      videoAutoplay: c.querySelector('video')?.hasAttribute('autoplay'),
      videoLoop: c.querySelector('video')?.hasAttribute('loop'),
      videoMuted: c.querySelector('video')?.hasAttribute('muted'),
      isSlider: !!c.querySelector('.th-slider'),
      slideCount: c.querySelectorAll('.th-slide').length,
      hasNav: !!c.querySelector('.th-nav-btn'),
      hasDots: !!c.querySelector('.th-dots')
    })));

    assert(homeProjects.length === 9, `Homepage renders exactly 9 featured projects (got: ${homeProjects.length})`);

    const hasRemovedProject = homeProjects.some(p => p.title.includes('Creative Studio Showreel') || (p.videoSrc && p.videoSrc.includes('video-editing-demo.mp4')));
    assert(!hasRemovedProject, 'Creative Studio Showreel (beer bottle video) is REMOVED from homepage');

    const videoProjects = homeProjects.filter(p => p.cat === 'video');
    assert(videoProjects.length === 3, `Exactly 3 video projects on homepage (got: ${videoProjects.length})`);
    console.log('  Video project titles on home:', videoProjects.map(v => v.title).join(' | '));

    const allVideosContinuous = videoProjects.every(p => p.hasVideo && p.videoAutoplay && p.videoLoop && p.videoMuted);
    assert(allVideosContinuous, 'All video projects have autoplay, loop, and muted for continuous playback');

    // Test slider on a card with multiple images
    const multiImageCard = homeProjects.find(p => p.isSlider);
    assert(!!multiImageCard, `Multi-image cards render swipeable slider (found: ${multiImageCard?.title} with ${multiImageCard?.slideCount} slides)`);
    assert(multiImageCard?.hasNav && multiImageCard?.hasDots, 'Slider has left/right nav buttons and dot indicators');

    // Test sliding by clicking next button on the first slider
    const initialSlideIdx = await page.$eval('.th-slider', el => el.scrollLeft);
    await page.click('.th .th-nav-next');
    await page.waitForTimeout(500);
    const newSlideIdx = await page.$eval('.th-slider', el => el.scrollLeft);
    assert(newSlideIdx > initialSlideIdx, `Clicking next button slides images forward (went from ${initialSlideIdx} to ${newSlideIdx}px)`);

    console.log('\n--- 2. Testing Projects Catalog (projects.html) ---');
    await page.goto('http://127.0.0.1:4205/projects.html');
    await page.waitForSelector('#grid .proj', { timeout: 10000 });

    const catalogCount = await page.$$eval('#grid .proj', cards => cards.length);
    assert(catalogCount >= 25, `Projects catalog renders complete portfolio (got: ${catalogCount})`);

    const catalogHasRemoved = await page.$$eval('#grid .proj h3', titles => titles.some(t => t.textContent.includes('Creative Studio Showreel')));
    assert(!catalogHasRemoved, 'Creative Studio Showreel is NOT present in full catalog either');

    // Test filter tabs
    await page.click('#filters button[data-f="video"]');
    await page.waitForTimeout(300);
    const filteredVideos = await page.$$eval('#grid .proj', cards => cards.filter(c => !c.hidden).length);
    assert(filteredVideos >= 5, `Video filter works (shows ${filteredVideos} video projects)`);

    console.log(`\n========================================`);
    console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================`);

    await browser.close();
  } catch (err) {
    console.error('Test execution error:', err);
  } finally {
    server.close();
  }
});
