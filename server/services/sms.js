const { normalizePhone } = require('./otp');
const devOtp = require('./devOtp');

async function sendPasswordResetOtpSms({ to, otp, minutes }) {
  if (devOtp.record('mobile', { to, otp, minutes, purpose: 'password-reset' })) return;
  const webhook = process.env.SMS_WEBHOOK_URL;
  if (!webhook) {
    const err = new Error('Mobile OTP is not configured on server. Set SMS_WEBHOOK_URL or use email OTP.');
    err.status = 503;
    throw err;
  }
  const phone = normalizePhone(to);
  const message = `SR Snooker Club admin password reset OTP: ${otp}. Expires in ${minutes} minutes.`;
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.SMS_WEBHOOK_AUTH) headers.Authorization = process.env.SMS_WEBHOOK_AUTH;

  const res = await fetch(webhook, {
    method: 'POST',
    headers,
    body: JSON.stringify({ to: phone, message, otp, minutes })
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`SMS provider error${text ? ': ' + text.slice(0, 120) : ''}`);
    err.status = 502;
    throw err;
  }
}

async function sendSetupOtpSms({ to, otp, minutes }) {
  if (devOtp.record('mobile', { to, otp, minutes, purpose: 'admin-setup' })) return;
  const webhook = process.env.SMS_WEBHOOK_URL;
  if (!webhook) {
    const err = new Error('Mobile OTP is not configured on server. Set SMS_WEBHOOK_URL.');
    err.status = 503;
    throw err;
  }
  const phone = normalizePhone(to);
  const message = `SR Snooker Club owner setup mobile verification OTP: ${otp}. Expires in ${minutes} minutes.`;
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.SMS_WEBHOOK_AUTH) headers.Authorization = process.env.SMS_WEBHOOK_AUTH;

  const res = await fetch(webhook, {
    method: 'POST',
    headers,
    body: JSON.stringify({ to: phone, message, otp, minutes, purpose: 'admin-setup' })
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`SMS provider error${text ? ': ' + text.slice(0, 120) : ''}`);
    err.status = 502;
    throw err;
  }
}

module.exports = { sendPasswordResetOtpSms, sendSetupOtpSms };
