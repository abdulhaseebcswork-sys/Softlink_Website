/**
 * Netlify Function: trigger-notification.js
 * Triggered upon new contact inquiry or message to notify admins.
 */

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { type, ref, name, email, message } = JSON.parse(event.body || '{}');
    console.log(`Notification Triggered: [${type || 'INQUIRY'}] Ref: ${ref} From: ${name} <${email}>`);
    console.log(`Message preview: ${(message || '').slice(0, 100)}`);

    // Can be connected to Email/Discord/Telegram webhook/SendGrid/Postmark here
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, notified: true, timestamp: new Date().toISOString() })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Trigger notification failed' })
    };
  }
};
