const fs = require('fs');
const path = require('path');

fs.mkdirSync('admin/css', { recursive: true });
fs.mkdirSync('admin/js', { recursive: true });
fs.mkdirSync('admin/images', { recursive: true });

fs.copyFileSync('frontend/admin/admin.css', 'admin/admin.css');
fs.copyFileSync('frontend/admin/admin.css', 'admin/css/admin.css');
fs.copyFileSync('frontend/admin/admin.js', 'admin/admin.js');
fs.copyFileSync('frontend/admin/login.html', 'admin/login.html');
fs.copyFileSync('frontend/admin/index.html', 'admin/index.html');

fs.copyFileSync('shared/config.js', 'admin/js/config.js');
fs.copyFileSync('shared/supabase.js', 'admin/js/supabase.js');
fs.copyFileSync('shared/utilities.js', 'admin/js/utilities.js');

function cpR(src, dst) {
  if (!fs.existsSync(src)) return;
  for (const item of fs.readdirSync(src)) {
    const s = path.join(src, item);
    const d = path.join(dst, item);
    if (fs.statSync(s).isDirectory()) {
      fs.mkdirSync(d, { recursive: true });
      cpR(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}
cpR('frontend/images', 'admin/images');

console.log('admin folder base files initialized successfully');
