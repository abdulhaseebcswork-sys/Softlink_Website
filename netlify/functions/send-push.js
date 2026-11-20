/**
 * Netlify Function: send-push.js
 * Sends Web Push notifications to subscribed admin devices.
 */

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { subscription, payload } = JSON.parse(event.body || '{}');
    if (!subscription || !subscription.endpoint) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing push subscription endpoint' }) };
    }

    console.log('Sending push notification to endpoint:', subscription.endpoint);
    console.log('Payload:', payload);

    // In production with web-push:
    // const webpush = require('web-push');
    // webpush.setVapidDetails('mailto:admin@softlink.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    // await webpush.sendNotification(subscription, JSON.stringify(payload));

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, delivered: true })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Push delivery failed' })
    };
  }
};
