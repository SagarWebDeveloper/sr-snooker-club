const nodemailer = require('nodemailer');
const devOtp = require('./devOtp');

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host || !user || !pass) {
    const err = new Error('Email OTP is not configured on server');
    err.status = 503;
    throw err;
  }
  return nodemailer.createTransport({
    host,
    port,
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465,
    auth: { user, pass }
  });
}

async function sendPasswordResetOtp({ to, otp, minutes }) {
  if (devOtp.record('email', { to, otp, minutes, purpose: 'password-reset' })) return;
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const subject = 'SR Snooker Club - Admin Password Reset OTP';
  const text = `Your SR Snooker Club admin password reset OTP is ${otp}. It expires in ${minutes} minutes. If you did not request this, ignore this email.`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111">
      <h2 style="margin:0 0 12px">SR Snooker Club</h2>
      <p>Your admin password reset OTP is:</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:4px;margin:12px 0">${otp}</p>
      <p>This OTP expires in <b>${minutes} minutes</b>.</p>
      <p>If you did not request this, you can ignore this email.</p>
    </div>`;
  await transporter.sendMail({ from, to, subject, text, html });
}

async function sendSetupOtp({ to, otp, minutes }) {
  if (devOtp.record('email', { to, otp, minutes, purpose: 'admin-setup' })) return;
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const subject = 'SR Snooker Club - Verify Your Email (Admin Setup)';
  const text = `Your SR Snooker Club owner setup email verification OTP is ${otp}. It expires in ${minutes} minutes. If you did not request this, ignore this email.`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111">
      <h2 style="margin:0 0 12px">SR Snooker Club — Owner Setup</h2>
      <p>Your email verification OTP is:</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:4px;margin:12px 0">${otp}</p>
      <p>This OTP expires in <b>${minutes} minutes</b>. You will also receive a separate OTP on your mobile number; both are required to create the owner account.</p>
      <p>If you did not request this, you can ignore this email.</p>
    </div>`;
  await transporter.sendMail({ from, to, subject, text, html });
}

module.exports = { sendPasswordResetOtp, sendSetupOtp };
