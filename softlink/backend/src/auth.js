const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./db');

function ensureAdmin() {
  if (db.data.admin) return;
  const username = (process.env.ADMIN_USER || 'admin').trim();
  let password = process.env.ADMIN_PASSWORD;
  let generated = false;
  if (!password) { password = require('crypto').randomBytes(9).toString('base64url'); generated = true; }
  db.data.admin = { username, hash: bcrypt.hashSync(password, 12) };
  db.save();
  console.log('\n==============================================');
  console.log(' Admin account created');
  console.log('  username:', username);
  console.log('  password:', generated ? password + '   (generated - change it in Admin > Settings)' : '(taken from ADMIN_PASSWORD in .env)');
  console.log('==============================================\n');
}
const sign = () => jwt.sign({ role: 'admin' }, db.data.meta.jwtSecret, { expiresIn: '12h' });
function requireAdmin(req, res, next) {
  const h = req.headers.authorization || '';
  try { jwt.verify(h.replace(/^Bearer /, ''), db.data.meta.jwtSecret); next(); }
  catch (e) { res.status(401).json({ error: 'Please log in again.' }); }
}
module.exports = { ensureAdmin, sign, requireAdmin, bcrypt };
