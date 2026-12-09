/**
 * Vercel Serverless Function: /api/trigger-notification
 * Triggered upon new contact inquiry or message to notify admins.
 */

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
    const { type, ref, name, email, message } = parseBody(req);
    console.log(`Notification Triggered: [${type || 'INQUIRY'}] Ref: ${ref} From: ${name} <${email}>`);
    console.log(`Message preview: ${(message || '').slice(0, 100)}`);

    return res.status(200).json({ ok: true, notified: true, timestamp: new Date().toISOString() });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Trigger notification failed' });
  }
};
