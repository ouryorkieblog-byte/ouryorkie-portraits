import SibApiV3Sdk from 'sib-api-v3-sdk';

const SENDER = { name: 'OurYorkie.com', email: 'info@ouryorkie.com' };
const OWNER = process.env.OWNER_EMAIL || 'info@ouryorkie.com';

function send(message) {
  SibApiV3Sdk.ApiClient.instance.authentications['api-key'].apiKey = process.env.BREVO_API_KEY;
  return new SibApiV3Sdk.TransactionalEmailsApi().sendTransacEmail({ sender: SENDER, ...message });
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Tells you about an order that needs your help.
export function emailOwner(problem, order) {
  return send({
    to: [{ email: OWNER }],
    subject: 'Portrait order needs your help: ' + problem,
    htmlContent: `<p>${esc(problem)}</p><ul>
      <li>Customer: ${esc(order.email)}</li><li>Style: ${esc(order.style)}</li>
      <li>Photo: ${esc(order.photoUrl)}</li><li>PayPal order: ${esc(order.orderId)}</li>
      <li>Details: ${esc(order.details)}</li></ul>`,
  });
}

// Same email as before.
// The test version sends it to you instead of the pretend buyer.
export function emailCustomer({ email, styleName, imageUrl, downloadUrl }) {
  const test = process.env.VERCEL_ENV === 'preview';
  return send({
    to: [{ email: test ? OWNER : email }],
    subject: `${test ? '[TEST] ' : ''}Your ${styleName} Portrait is ${imageUrl ? 'Ready! 🐾' : 'on its way 🐾'}`,
    htmlContent: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#2C1810;">
            <div style="background:#2C1810;padding:32px;text-align:center;">
              <h1 style="font-family:Georgia,serif;color:#fff;margin:0;">Your Yorkie Portrait<br><em style="color:#E8B87A;">is Ready!</em></h1>
            </div>
            <div style="padding:32px;background:#fffaf5;">
              <p style="font-size:16px;line-height:1.7;">Thank you for your order! Your <strong>${styleName}</strong> portrait has been generated and is ready to download.</p>
              ${imageUrl ? `
              <div style="text-align:center;margin:24px 0;">
                <img src="${imageUrl}" style="max-width:100%;border-radius:12px;" alt="Your Yorkie Portrait">
              </div>
              <p style="text-align:center;margin-bottom:8px;">
                <a href="${downloadUrl}" style="background:#C8853A;color:#fff;padding:16px 36px;border-radius:50px;text-decoration:none;font-weight:700;display:inline-block;font-size:16px;">Download Your Portrait</a>
              </p>
              <p style="text-align:center;font-size:12px;color:#aaa;margin-top:8px;">Click the button above to save your portrait directly to your device.</p>
              ` : '<p>Your portrait is being processed and will arrive shortly in a follow-up email.</p>'}
              <div style="background:#fff8f0;border:1px solid #e8d9c4;border-radius:12px;padding:20px 24px;margin-top:24px;">
                <p style="font-size:15px;color:#2C1810;margin:0 0 10px;font-weight:700;">Not quite right?</p>
                <p style="font-size:14px;color:#6B5C4E;margin:0 0 12px;line-height:1.7;">If your portrait does not look like your Yorkie, just reply to this email with your original photo and we will regenerate it for you. We want you to love it.</p>
                <p style="font-size:12px;color:#aaa;margin:0;line-height:1.6;">Please note that as a custom digital product, portraits are non-refundable once generated. We are always happy to do a redo if something looks off.</p>
              </div>
              <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #e8d9c4;padding-top:16px;">Questions? Reply to this email and we will help straight away.<br><strong>OurYorkie.com</strong></p>
            </div>
          </div>
        `,
  });
}
