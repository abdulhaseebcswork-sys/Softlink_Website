const fs = require('fs');

const tabs = ['team', 'projects', 'inquiries', 'notifications', 'admins', 'earnings', 'reviews', 'settings', 'chats'];
tabs.forEach(tab => {
  const content = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Admin - ${tab.toUpperCase()} | SOFTLINK</title>
  <meta http-equiv="refresh" content="0; url=index.html#${tab}">
</head>
<body>
  <script>location.replace('index.html#${tab}');</script>
</body>
</html>`;
  fs.writeFileSync(`admin/${tab}.html`, content, 'utf8');
});
console.log('Direct tab pages created in admin/');
