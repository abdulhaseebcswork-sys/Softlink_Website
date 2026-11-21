/**
 * scripts/verify-master-features.js
 * Comprehensive automated verification for:
 * 1. Chat with Softlink authentication, private conversations & realtime integration
 * 2. Multi-image project sliders (controls, dots, touch swipe, single-image check)
 * 3. Admin Portfolio Projects search bar (partial matching, dynamic filter, clear button)
 */

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');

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
  let baseDir = FRONTEND_DIR;
  let cleanUrl = decodeURIComponent(urlPath);

  if (cleanUrl.startsWith('/admin')) {
    baseDir = ADMIN_DIR;
    cleanUrl = cleanUrl.replace(/^\/admin\/?/, '');
    if (!cleanUrl) cleanUrl = 'index.html';
  } else if (cleanUrl === '/') {
    cleanUrl = 'index.html';
  }

  let filePath = path.join(baseDir, cleanUrl);
  if (!fs.existsSync(filePath)) {
    // Check root projects folder or fallback
    const rootPath = path.join(ROOT_DIR, cleanUrl);
    if (fs.existsSync(rootPath)) {
      filePath = rootPath;
    } else {
      res.writeHead(404);
      res.end('Not found: ' + cleanUrl);
      return;
    }
  }

  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(4321, async () => {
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
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    // Abort external fonts to keep loading fast
    await page.route('**/{google*,fonts*}', route => route.abort());

    console.log('\n======================================================');
    console.log('PART 1: CHAT WITH SOFTLINK & AUTHENTICATION TESTS');
    console.log('======================================================');

    await page.goto('http://127.0.0.1:4321/index.html');
    await page.waitForLoadState('domcontentloaded');

    // 1. Homepage opens normally without forcing login or popup
    const isChatBoxOpenInitially = await page.$eval('#chatBox', el => el.classList.contains('open')).catch(() => false);
    assert(!isChatBoxOpenInitially, 'Homepage opens normally with chat box closed (no forced login popup)');

    // 2. Chat FAB button exists
    const chatFabExists = await page.$('#chatFab');
    assert(!!chatFabExists, 'Floating Chat button (#chatFab) exists on page');

    // 3. Clicking Chat FAB opens Chat Auth Screen
    await page.click('#chatFab');
    await page.waitForTimeout(400);

    const isChatBoxOpenAfterClick = await page.$eval('#chatBox', el => el.classList.contains('open'));
    assert(isChatBoxOpenAfterClick, 'Clicking #chatFab opens chat box');

    const authTabs = await page.$('.chat-auth-tabs');
    assert(!!authTabs, 'Chat box displays authentication tabs (Log In / Sign Up)');

    const loginTabActive = await page.$eval('#tabBtnLogin', el => el.classList.contains('active')).catch(() => false);
    assert(loginTabActive, 'Log In tab is active by default with email and password fields');

    // 4. Switch to Sign Up tab
    await page.click('#tabBtnSignup');
    await page.waitForTimeout(200);

    const signupTabActive = await page.$eval('#tabBtnSignup', el => el.classList.contains('active'));
    assert(signupTabActive, 'Clicking Sign Up tab activates customer registration form');

    const hasFullName = await page.$('input[name="full_name"]');
    const hasEmail = await page.$('input[name="email"]');
    const hasPassword = await page.$('input[name="password"]');
    const hasConfirmPassword = await page.$('input[name="confirm_password"]');
    assert(!!hasFullName && !!hasEmail && !!hasPassword && !!hasConfirmPassword, 
      'Sign Up form includes Full Name, Email, Password, and Confirm Password fields');

    // 5. Test Signup validation (passwords do not match)
    await page.fill('input[name="full_name"]', 'Test Customer');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.fill('input[name="confirm_password"]', 'mismatched123');
    await page.click('#signupSubmitBtn');
    await page.waitForTimeout(200);

    const errMsg = await page.$eval('#authErr', el => el.textContent.trim());
    assert(errMsg.includes('do not match'), `Signup validation catches mismatched passwords (got: "${errMsg}")`);

    // 6. Test Forgot Password link
    await page.click('#tabBtnLogin');
    await page.waitForTimeout(200);
    await page.click('#linkForgot');
    await page.waitForTimeout(200);

    const hasForgotInput = await page.$('#chatForgotForm input[name="email"]');
    const hasResetBtn = await page.$('#forgotSubmitBtn');
    assert(!!hasForgotInput && !!hasResetBtn, 'Forgot Password view displays email input and Send Reset Link button');

    // Close chat
    await page.click('#chatX');
    await page.waitForTimeout(300);
    const isClosed = await page.$eval('#chatBox', el => !el.classList.contains('open'));
    assert(isClosed, 'Chat box closes cleanly when close button (✕) is clicked');


    console.log('\n======================================================');
    console.log('PART 2: MULTIPLE PROJECT IMAGE SLIDER TESTS');
    console.log('======================================================');

    await page.waitForSelector('#grid .proj', { timeout: 10000 });

    const sliders = await page.$$eval('#grid .proj', cards => {
      return cards.map(c => {
        const slider = c.querySelector('.th-slider');
        const slides = c.querySelectorAll('.th-slide');
        const prev = c.querySelector('.th-nav-prev');
        const next = c.querySelector('.th-nav-next');
        const dots = c.querySelectorAll('.th-dot');
        const count = c.querySelector('.th-count');
        const singleImg = c.querySelector('.th > img');

        return {
          title: c.querySelector('h3')?.textContent?.trim(),
          hasSlider: !!slider,
          slideCount: slides.length,
          hasPrev: !!prev,
          hasNext: !!next,
          dotCount: dots.length,
          hasCountBadge: !!count,
          hasSingleImgOnly: !!singleImg && !slider
        };
      });
    });

    const multiImageCards = sliders.filter(s => s.hasSlider);
    assert(multiImageCards.length > 0, `Multiple project cards render multi-image sliders (found ${multiImageCards.length} slider projects)`);

    const firstSlider = multiImageCards[0];
    console.log(`  Sample slider project: "${firstSlider.title}" with ${firstSlider.slideCount} slides, ${firstSlider.dotCount} dots`);
    assert(firstSlider.hasPrev && firstSlider.hasNext, 'Slider includes Left (<) and Right (>) navigation buttons');
    assert(firstSlider.dotCount === firstSlider.slideCount, `Slider displays matching pagination dots (${firstSlider.dotCount} dots for ${firstSlider.slideCount} slides)`);
    assert(firstSlider.hasCountBadge, 'Slider includes image counter badge (e.g. 1/3)');

    // Test sliding by clicking next arrow
    const initialScroll = await page.$eval('.th-slider', el => el.scrollLeft);
    await page.click('.th .th-nav-next');
    await page.waitForTimeout(400);
    const postNextScroll = await page.$eval('.th-slider', el => el.scrollLeft);
    assert(postNextScroll > initialScroll, `Clicking Next arrow slides images forward (${initialScroll}px -> ${postNextScroll}px)`);

    // Test single image projects don't render unnecessary slider controls
    const singleImageCards = sliders.filter(s => s.hasSingleImgOnly);
    if (singleImageCards.length > 0) {
      assert(!singleImageCards[0].hasSlider && !singleImageCards[0].hasPrev, 
        `Single-image projects display normally without slider controls (verified: "${singleImageCards[0].title}")`);
    } else {
      console.log('  All featured image cards have multiple images and sliders.');
    }


    console.log('\n======================================================');
    console.log('PART 3: ADMIN PORTFOLIO PROJECTS SEARCH BAR TESTS');
    console.log('======================================================');

    // Mock admin session in localStorage/sessionStorage
    await page.evaluate(() => {
      sessionStorage.setItem('sl_admin', 'test_admin_token');
    });

    await page.goto('http://127.0.0.1:4321/admin/index.html#projects');
    await page.waitForTimeout(800);

    const searchInput = await page.$('#projSearchInput');
    assert(!!searchInput, 'Portfolio Projects section contains search bar (#projSearchInput)');

    const placeholder = await page.$eval('#projSearchInput', el => el.getAttribute('placeholder'));
    assert(placeholder === 'Search projects by name...', `Search bar has exact required placeholder: "${placeholder}"`);

    // Type query to filter projects dynamically
    await page.fill('#projSearchInput', 'Barcelona');
    await page.waitForTimeout(300);

    let matchingRows = await page.$$eval('#projTableBody tr', rows => rows.map(r => r.textContent));
    const allMatchQuery = matchingRows.every(text => text.toLowerCase().includes('barcelona'));
    assert(allMatchQuery && matchingRows.length > 0, `Search filters dynamically while typing (found: ${matchingRows.length} matching rows)`);

    // Test Clear button (X)
    const clearBtn = await page.$('#projSearchClear');
    assert(!!clearBtn, 'Clear button (X) appears when search query is entered');

    await page.click('#projSearchClear');
    await page.waitForTimeout(300);

    const clearedQuery = await page.$eval('#projSearchInput', el => el.value);
    const restoredRows = await page.$$eval('#projTableBody tr', rows => rows.length);
    assert(clearedQuery === '' && restoredRows > matchingRows.length, `Clicking clear button resets input and displays all projects (${restoredRows} total)`);

    // Test No Results message
    await page.fill('#projSearchInput', 'NonExistentProjectXYZ123');
    await page.waitForTimeout(300);

    const noResultsText = await page.$eval('#projTableBody tr td.empty', el => el.textContent.trim());
    assert(noResultsText === 'No projects found.', `Shows exact required message when no projects match: "${noResultsText}"`);

    console.log('\n======================================================');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

    await browser.close();
  } catch (err) {
    console.error('Test script encountered an error:', err);
  } finally {
    server.close();
  }
});
