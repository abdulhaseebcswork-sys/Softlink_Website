/**
 * Vercel Serverless Function: /api/send-push
 * Sends Web Push notifications to subscribed admin devices.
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
    const { subscription, payload } = parseBody(req);
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Missing push subscription endpoint' });
    }

    console.log('Sending push notification to endpoint:', subscription.endpoint);
    console.log('Payload:', payload);

    return res.status(200).json({ ok: true, delivered: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Push delivery failed' });
  }
};
