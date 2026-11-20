const fs = require('fs');

const css = `
/* Image Slider & Swipe */
.th-slider { display: flex; width: 100%; height: 100%; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; -webkit-overflow-scrolling: touch; scrollbar-width: none; cursor: grab; user-select: none; }
.th-slider.dragging { cursor: grabbing; scroll-behavior: auto; }
.th-slider::-webkit-scrollbar { display: none; }
.th-slide { flex: 0 0 100%; width: 100%; height: 100%; scroll-snap-align: start; position: relative; }
.th-slide img { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.th-nav-btn { position: absolute; top: 50%; transform: translateY(-50%); width: 32px; height: 32px; border-radius: 50%; background: rgba(22, 19, 43, 0.78); color: #fff; border: 1px solid rgba(255, 255, 255, 0.25); display: flex; align-items: center; justify-content: center; font-size: 13px; cursor: pointer; z-index: 4; opacity: 0; transition: opacity 0.25s, background 0.2s, transform 0.2s; }
.proj:hover .th-nav-btn, .th:hover .th-nav-btn { opacity: 1; }
@media (hover: none), (max-width: 900px) { .th-nav-btn { opacity: 0.88; } }
.th-nav-prev { left: 8px; }
.th-nav-next { right: 8px; }
.th-nav-btn:hover { background: var(--p, #7C3AED); transform: translateY(-50%) scale(1.08); }
.th-dots { position: absolute; bottom: 8px; left: 0; right: 0; display: flex; justify-content: center; align-items: center; gap: 5px; z-index: 4; pointer-events: none; }
.th-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255, 255, 255, 0.45); transition: background 0.25s, transform 0.25s; }
.th-dot.active { background: #fff; transform: scale(1.4); }
.th-count { position: absolute; right: 12px; top: 12px; background: rgba(22, 19, 43, 0.78); color: #fff; font-size: 0.75rem; font-weight: 600; padding: 3px 8px; border-radius: 12px; backdrop-filter: blur(6px); z-index: 3; pointer-events: none; display: flex; align-items: center; gap: 4px; }
`;

const files = [
  'D:/softlink-project/frontend/agency.css',
  'D:/softlink-project/frontend/css/agency.css',
  'D:/softlink-project/softlink/frontend/agency.css'
];

for (const f of files) {
  if (fs.existsSync(f)) {
    let content = fs.readFileSync(f, 'utf8');
    if (!content.includes('.th-slider')) {
      content += '\n' + css;
      fs.writeFileSync(f, content, 'utf8');
      console.log('Appended slider CSS to:', f);
    }
  }
}
