export async function sendEmail({ to, subject, html }) {
  if (!process.env.EMAIL_API_KEY || !process.env.EMAIL_FROM) {
    throw Object.assign(new Error('Email delivery is not configured. Set EMAIL_API_KEY and EMAIL_FROM.'), { status: 503, code: 'email_not_configured' });
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.EMAIL_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html }),
  });
  if (!response.ok) throw Object.assign(new Error('Email provider could not send the message.'), { status: 502, code: 'email_delivery_failed' });
  return response.json();
}
