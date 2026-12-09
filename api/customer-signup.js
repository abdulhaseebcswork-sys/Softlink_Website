/**
 * Vercel Serverless Function: /api/customer-signup
 * Automatically creates and confirms/activates a customer account without email rate limits.
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://sjixrcplargywolkldwe.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body || '{}'); } catch { return {}; }
  }
  return req.body;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { name, email, password } = parseBody(req);
    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !password || cleanName.length < 2) {
      return res.status(400).json({ error: 'Please provide full name, email, and password.' });
    }

    if (!SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Server configuration error: missing service key.' });
    }

    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: { full_name: cleanName }
      })
    });

    const data = await authRes.json();
    if (!authRes.ok) {
      return res.status(authRes.status).json({ error: data.msg || data.message || 'Registration failed' });
    }

    try {
      await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          id: data.id,
          full_name: cleanName,
          email: cleanEmail,
          role: 'customer'
        })
      });
    } catch {}

    return res.status(200).json({ ok: true, user: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
};
