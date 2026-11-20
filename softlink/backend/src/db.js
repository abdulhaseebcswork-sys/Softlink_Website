// Tiny JSON-file database (no native modules, easy to back up: copy data/db.json).
// For high traffic, swap this module for SQLite/Postgres; the rest of the code only uses db.data.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'db.json');
fs.mkdirSync(path.dirname(FILE), { recursive: true });

const empty = () => ({ meta: { jwtSecret: crypto.randomBytes(48).toString('hex') }, admin: null,
  projects: [], clients: [], reviews: [], inquiries: [], orders: [], chats: [] });

let data;
try { data = { ...empty(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (e) { data = empty(); }

function save() {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, FILE);
}
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const code = prefix => `${prefix}-${now().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

module.exports = { get data() { return data; }, save, id, now, code };
