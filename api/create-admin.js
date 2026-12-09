/**
 * Vercel Serverless Function: /api/create-admin
 * Server-side endpoint to provision an admin account.
 * Requires x-provision-secret or Authorization Bearer ADMIN_PROVISION_SECRET.
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://sjixrcplargywolkldwe.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PROVISION_SECRET = process.env.ADMIN_PROVISION_SECRET || 'SoftlinkProvisionSecret2026!';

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

  const authHeader = req.headers['x-provision-secret'] || req.headers['authorization'];
  if (authHeader !== PROVISION_SECRET && authHeader !== `Bearer ${PROVISION_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized provisioning request' });
  }

  try {
    if (!SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Server configuration error: missing service key.' });
    }

    const { email, password } = parseBody(req);
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true
      })
    });

    const data = await authRes.json();
    if (!authRes.ok) {
      return res.status(authRes.status).json({ error: data.message || 'Creation failed' });
    }

    await fetch(`${SUPABASE_URL}/rest/v1/admins`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify({ user_id: data.id })
    });

    return res.status(201).json({ ok: true, user_id: data.id, email });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
};
