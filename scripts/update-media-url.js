const fs = require('fs');
const files = [
  'D:/softlink-project/frontend/supabase.js',
  'D:/softlink-project/frontend/js/supabase.js',
  'D:/softlink-project/shared/supabase.js',
  'D:/softlink-project/admin/js/supabase.js',
  'D:/softlink-project/admin/supabase.js',
  'D:/softlink-project/softlink/frontend/supabase.js'
];

for (const f of files) {
  if (fs.existsSync(f)) {
    let content = fs.readFileSync(f, 'utf8');
    const target = "if (pathOrUrl.startsWith('images/') || pathOrUrl.endsWith('.mp4')) return pathOrUrl;";
    const replacement = "if (pathOrUrl.startsWith('projects/') || pathOrUrl.startsWith('assets/') || pathOrUrl.startsWith('images/') || pathOrUrl.endsWith('.mp4')) return pathOrUrl;";
    if (content.includes(target)) {
      content = content.replace(target, replacement);
      fs.writeFileSync(f, content, 'utf8');
      console.log('Updated:', f);
    }
  }
}
