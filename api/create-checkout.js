import { APP } from '../lib/app.js';
import { createOrder } from '../lib/paypal.js';
import { stylePrompts } from '../lib/styles.js';
import { toPath } from '../lib/photos.js';


export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://ouryorkie.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  const { style, photoUrl } = req.body || {};
  const photoPath = toPath(photoUrl);
  if (!Object.hasOwn(stylePrompts, style ?? '') || !photoPath) {
    return res.status(400).json({ error: 'Missing or invalid style or photo' });
  }
  // The order travels inside the PayPal payment, so it cannot be changed later.
  const customId = style + '|' + photoPath;
  if (customId.length > 127) return res.status(400).json({ error: 'Photo name is too long' });

  try {
    const order = await createOrder({
      customId,
      style,
      returnUrl: APP + '/api/paypal-return',
      cancelUrl: 'https://ouryorkie.com/yorkie-portraits/',
    });
    res.json({ url: order.url });
  } catch (err) {
    console.error('Checkout error:', err.message);
    res.status(500).json({ error: 'Could not start the payment' });
  }
}
