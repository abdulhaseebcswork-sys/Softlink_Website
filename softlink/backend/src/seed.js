// Runs once on an empty database so the site looks the same as before. Edit everything later in the admin panel.
const db = require('./db');
module.exports = function seed() {
  const d = db.data;
  if (d.projects.length || d.clients.length || d.meta.seeded) return;
  const P = (cat, title, desc, tags, extra = {}) => ({ id: db.id(), cat, title, desc, tags, image: '', video: '', featured: true, sample: false, createdAt: db.now(), ...extra });
  d.projects.push(
    P('mobile', 'Flutter E-Commerce', 'Shopping app with secure login, product browsing, cart and order tracking.', ['Flutter', 'Dart', 'REST API']),
    P('mobile', 'Flutter Collage Alert', 'Real-time college announcements, events and alerts for students and faculty.', ['Flutter', 'Firebase']),
    P('mobile', 'Flutter Digital Art Gallery', 'Explore, upload and discuss artworks with favorites and community comments.', ['Flutter', 'AI tagging'], { featured: false }),
    P('mobile', 'Flutter Time Zone Pro', 'Compare and convert global time zones, with offline mode and voice assistant.', ['Flutter', 'Timezones API'], { featured: false }),
    P('web', 'Business Website', 'Responsive multi-page company site with a working contact form.', ['HTML', 'CSS', 'JavaScript'], { sample: true }),
    P('video', 'Promo Reel', 'Fast-paced promo edit with color grading and sound design.', ['Premiere Pro', 'After Effects'], { video: 'video-editing-demo.mp4' }),
    P('design', 'Brand Identity Kit', 'Logo, color palette and social media templates.', ['Illustrator', 'Photoshop'], { sample: true })
  );
  [['Barcelona Taxi Transfer', 'images/logos/barcelona-taxi-transfer.png'], ['Five Guys Kitchen', 'images/logos/five-guys-kitchen.png'], ['My Car Wash', 'images/logos/my-car-wash.png']]
    .forEach(([name, logo]) => d.clients.push({ id: db.id(), name, logo, createdAt: db.now() }));
  d.meta.seeded = true;
  db.save();
};
