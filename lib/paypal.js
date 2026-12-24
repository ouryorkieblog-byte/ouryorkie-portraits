// Talks to PayPal. PAYPAL_ENV must be "live" for real money. Anything else uses PayPal's test mode.
export const PRICE = '19.00';
export const CURRENCY = 'USD';

const base = () => process.env.PAYPAL_ENV === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

async function getToken() {
  const { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET } = process.env;
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) throw new Error('PayPal keys are missing');
  const r = await fetch(base() + '/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(PAYPAL_CLIENT_ID + ':' + PAYPAL_CLIENT_SECRET).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('PayPal login failed: ' + r.status);
  return (await r.json()).access_token;
}

async function call(path, body) {
  const r = await fetch(base() + path, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + (await getToken()),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

export async function createOrder({ customId, style, returnUrl, cancelUrl }) {
  const { status, data } = await call('/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{
      amount: { currency_code: CURRENCY, value: PRICE },
      description: 'Yorkie Portrait. ' + style,
      custom_id: customId,
    }],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: 'OurYorkie.com',
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
          payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED',
          return_url: returnUrl,
          cancel_url: cancelUrl,
        },
      },
    },
  });
  const link = (data.links || []).find(l => l.rel === 'payer-action' || l.rel === 'approve');
  if (status >= 300 || !link) throw new Error('PayPal order failed: ' + status + ' ' + (data.name || ''));
  return { id: data.id, url: link.href };
}

// Takes the payment. PayPal allows this once per order, so refreshing the page cannot make a second portrait.
export async function captureOrder(orderId) {
  const { status, data } = await call('/v2/checkout/orders/' + encodeURIComponent(orderId) + '/capture');
  if (status >= 300) {
    const issue = data.details?.[0]?.issue || data.name || String(status);
    return { state: issue === 'ORDER_ALREADY_CAPTURED' ? 'already' : 'failed', issue };
  }
  const unit = data.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  return {
    state: capture?.status === 'COMPLETED' ? 'paid' : capture?.status === 'PENDING' ? 'pending' : 'failed',
    issue: capture?.status,
    amount: capture?.amount?.value,
    currency: capture?.amount?.currency_code,
    customId: capture?.custom_id || unit?.custom_id,
    email: data.payer?.email_address || data.payment_source?.paypal?.email_address,
  };
}
