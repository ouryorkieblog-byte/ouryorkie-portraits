// PayPal sends the customer here after they approve the payment.
import { waitUntil } from '@vercel/functions';
import { captureOrder, PRICE, CURRENCY } from '../lib/paypal.js';
import { stylePrompts } from '../lib/styles.js';
import { toUrl } from '../lib/photos.js';
import { emailOwner } from '../lib/emails.js';
import { fulfil } from '../lib/fulfil.js';

export const config = { maxDuration: 120 };

const page = (title, text) => `<!doctype html><meta name="viewport" content="width=device-width"><title>${title}</title>
<div style="font-family:Arial,sans-serif;max-width:520px;margin:80px auto;padding:0 20px;text-align:center;color:#2C1810">
<h1 style="font-family:Georgia,serif">${title}</h1><p style="line-height:1.7">${text}</p>
<p><a href="https://ouryorkie.com/yorkie-portraits/" style="color:#C8853A">Back to OurYorkie.com</a></p></div>`;

export default async function handler(req, res) {
  const orderId = req.query.token;
  if (req.method !== 'GET' || typeof orderId !== 'string' || !/^[A-Z0-9]{8,36}$/.test(orderId)) return res.status(400).end();
  const html = (code, title, text) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(code).send(page(title, text));
  };
  const tellOwner = (problem, order) => emailOwner(problem, { orderId, ...order }).catch(e => console.error('Owner email error:', e.message));

  let paid;
  try {
    paid = await captureOrder(orderId);
  } catch (err) {
    console.error('Capture error:', err.message);
    await tellOwner('we could not confirm a payment. Check it in PayPal', { details: err.message });
    return html(502, 'We are checking your payment', 'Please do not pay again. We will email you soon. Questions? Write to info@ouryorkie.com.');
  }

  if (paid.state === 'already') return res.redirect(303, 'https://ouryorkie.com/portrait-success/');
  if (paid.state === 'failed') {
    console.error('Payment not completed:', paid.issue);
    return html(402, 'The payment did not go through', 'Please try again, or write to info@ouryorkie.com and we will help.');
  }

  const [style, photoPath] = (paid.customId || '').split('|');
  const order = { orderId, email: paid.email, style, photoUrl: photoPath ? toUrl(photoPath) : '' };

  if (paid.state === 'pending') {
    await tellOwner('PayPal is still reviewing a payment. Send the portrait once it clears', order);
    return html(200, 'PayPal is reviewing your payment', 'We will send your portrait as soon as it clears. You do not need to pay again.');
  }
  if (paid.amount !== PRICE || paid.currency !== CURRENCY || !Object.hasOwn(stylePrompts, style) || !photoPath) {
    await tellOwner('a paid order does not look right', { ...order, details: `${paid.amount} ${paid.currency}` });
    return html(200, 'Thank you for your order', 'We are checking the details and will email you soon.');
  }

  waitUntil(fulfil(order));
  return res.redirect(303, 'https://ouryorkie.com/portrait-success/');
}
