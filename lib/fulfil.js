import { APP } from './app.js';
import Replicate from 'replicate';
import { stylePrompts } from './styles.js';
import { saveCopy } from './photos.js';
import { emailCustomer, emailOwner } from './emails.js';


export async function fulfil(order) {
  let imageUrl = null;
  let problem = null;
  let details = '';
  try {
    const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
    const output = await replicate.run('black-forest-labs/flux-kontext-pro', {
      input: {
        prompt: stylePrompts[order.style],
        input_image: order.photoUrl,
        aspect_ratio: '2:3',
        output_format: 'jpg',
        output_quality: 90,
        safety_tolerance: 2,
      },
    });
    const generated = Array.isArray(output) ? output[0] : output;
    if (!generated) throw new Error('No image came back');
    details = 'Portrait link, works for one hour only: ' + generated;
    imageUrl = await saveCopy(String(generated));
  } catch (err) {
    console.error('Portrait error:', err.message);
    problem = 'the portrait was not made or saved';
    details = err.message + ' ' + details;
  }

  const name = 'yorkie-' + order.style.replace(/\s+/g, '-').toLowerCase() + '.jpg';
  const downloadUrl = imageUrl && `${APP}/api/download?url=${encodeURIComponent(imageUrl)}&filename=${name}`;
  try {
    if (!order.email) throw new Error('PayPal gave no customer email');
    await emailCustomer({ email: order.email, styleName: order.style, imageUrl, downloadUrl });
  } catch (err) {
    console.error('Customer email error:', err.message);
    problem = problem || 'the customer email was not sent';
    details = err.message + ' ' + (imageUrl || '') + ' ' + details;
  }
  if (problem) await emailOwner(problem, { ...order, details }).catch(e => console.error('Owner email error:', e.message));
}
