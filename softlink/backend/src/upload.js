const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(DIR, { recursive: true });
const ALLOWED = { '.png': 1, '.jpg': 1, '.jpeg': 1, '.webp': 1, '.gif': 1, '.mp4': 1, '.webm': 1 };

const upload = multer({
  storage: multer.diskStorage({
    destination: DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: 80 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    const ok = ALLOWED[path.extname(file.originalname).toLowerCase()] && /^(image|video)\//.test(file.mimetype);
    cb(ok ? null : new Error('Only png, jpg, webp, gif, mp4 or webm files are allowed'), !!ok);
  }
});

// stored value looks like "/uploads/abc.png"
const urlOf = f => (f ? '/uploads/' + f.filename : '');
function removeFile(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  const p = path.join(DIR, path.basename(url));
  fs.unlink(p, () => {});
}
module.exports = { upload, urlOf, removeFile, DIR };
