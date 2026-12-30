require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const assert = require('assert');
const dns = require('dns');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

const captured = { email: [], mobile: [] };
const mailer = require('../services/mailer');
const sms = require('../services/sms');
mailer.sendSetupOtp = async ({ to, otp, minutes }) => { captured.email.push({ to, otp, minutes }); };
sms.sendSetupOtpSms = async ({ to, otp, minutes }) => { captured.mobile.push({ to, otp, minutes }); };

const routes = require('../routes');
const ensureIndexes = require('../services/setup').ensureIndexes;
const Admin = require('../models/Admin');
const AdminSetupState = require('../models/AdminSetupState');
const AdminRegistrationSession = require('../models/AdminRegistrationSession');
const AdminAuthLog = require('../models/AdminAuthLog');

const baseUri = process.env.MONGO_URI;
if (!baseUri) throw new Error('MONGO_URI missing in server/.env');
const testDbName = `sr_snooker_setup_test_${process.pid}`;
const testUri = baseUri.replace(/\/[^/?]+(\?.*)?$/, `/${testDbName}$1`);

let base = '';
let pass = 0;
let fail = 0;

async function check(name, fn) {
  try {
    await fn();
    pass += 1;
    console.log(`PASS ${name}`);
  } catch (err) {
    fail += 1;
    console.error(`FAIL ${name} -> ${err.message}`);
  }
}

async function req(method, url, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${url}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

function validForm(overrides = {}) {
  return {
    name: 'Owner Test',
    email: 'owner@example.com',
    phone: '9876543210',
    password: 'Owner@123',
    confirmPassword: 'Owner@123',
    ...overrides
  };
}

async function wipe() {
  await Promise.all([
    Admin.deleteMany({}),
    AdminSetupState.deleteMany({}),
    AdminRegistrationSession.deleteMany({}),
    AdminAuthLog.deleteMany({})
  ]);
  captured.email.length = 0;
  captured.mobile.length = 0;
  await AdminSetupState.create({ _id: 'singleton', setupCompleted: false });
}

(async () => {
  await mongoose.connect(testUri);
  await ensureIndexes();

  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use('/api', routes);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  base = `http://127.0.0.1:${server.address().port}/api`;

  await check('concurrent setup: exactly one admin created under race', async () => {
    await wipe();
    const r1 = await req('POST', '/auth/setup-request-otp', validForm({ email: 'a@example.com', phone: '9876543211' }));
    const r2 = await req('POST', '/auth/setup-request-otp', validForm({ email: 'b@example.com', phone: '9876543212' }));
    assert.strictEqual(r1.status, 200);
    assert.strictEqual(r2.status, 200);
    const [c1, c2] = await Promise.all([
      req('POST', '/auth/setup', { sessionId: r1.body.sessionId, emailOtp: captured.email[0].otp, mobileOtp: captured.mobile[0].otp }),
      req('POST', '/auth/setup', { sessionId: r2.body.sessionId, emailOtp: captured.email[1].otp, mobileOtp: captured.mobile[1].otp })
    ]);
    const codes = [c1.status, c2.status].sort();
    assert.deepStrictEqual(codes, [201, 409]);
    assert.strictEqual(await Admin.countDocuments(), 1);
    const state = await AdminSetupState.findById('singleton');
    assert.strictEqual(state.setupCompleted, true);
    assert.ok(state.completedBy);
  });

  await wipe();

  await check('01 setup status open before admin', async () => {
    const r = await req('GET', '/auth/setup-status');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.setupRequired, true);
  });
  await check('02 empty full name rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ name: '   ' }));
    assert.strictEqual(r.status, 400);
  });
  await check('03 control chars in full name rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ name: 'Owner\u0007Test' }));
    assert.strictEqual(r.status, 400);
  });
  await check('04 1-char full name rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ name: 'A' }));
    assert.strictEqual(r.status, 400);
  });
  await check('05 61-char full name rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ name: 'A'.repeat(61) }));
    assert.strictEqual(r.status, 400);
  });
  await check('06 invalid email rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ email: 'owner@bad' }));
    assert.strictEqual(r.status, 400);
  });
  await check('07 overlong email local part rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ email: `${'a'.repeat(65)}@example.com` }));
    assert.strictEqual(r.status, 400);
  });
  await check('08 mobile starting 5 rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ phone: '5876543210' }));
    assert.strictEqual(r.status, 400);
  });
  await check('09 9-digit mobile rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ phone: '987654321' }));
    assert.strictEqual(r.status, 400);
  });
  await check('10 11-digit mobile rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ phone: '98765432101' }));
    assert.strictEqual(r.status, 400);
  });

  let sessionId = '';
  await check('11 +91 mobile prefix accepted and normalized', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ phone: '+91 98765-43210' }));
    assert.strictEqual(r.status, 200);
    sessionId = r.body.sessionId;
    const s = await AdminRegistrationSession.findOne({ sessionId });
    assert.strictEqual(s.phone, '+919876543210');
  });
  await check('12 91 mobile prefix normalized', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ email: 'c@example.com', phone: '919876543212' }));
    assert.strictEqual(r.status, 200);
    const s = await AdminRegistrationSession.findOne({ sessionId: r.body.sessionId });
    assert.strictEqual(s.phone, '+919876543212');
  });
  await check('13 short password rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'A@1', confirmPassword: 'A@1' }));
    assert.strictEqual(r.status, 400);
  });
  await check('14 13-char password rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'Owner@1234567', confirmPassword: 'Owner@1234567' }));
    assert.strictEqual(r.status, 400);
  });
  await check('15 password without uppercase rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'owner@123', confirmPassword: 'owner@123' }));
    assert.strictEqual(r.status, 400);
  });
  await check('16 password without lowercase rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'OWNER@123', confirmPassword: 'OWNER@123' }));
    assert.strictEqual(r.status, 400);
  });
  await check('17 password without digit rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'Owner@abc', confirmPassword: 'Owner@abc' }));
    assert.strictEqual(r.status, 400);
  });
  await check('18 password without special char rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'Owner123', confirmPassword: 'Owner123' }));
    assert.strictEqual(r.status, 400);
  });
  await check('19 password with space rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ password: 'Owner @123', confirmPassword: 'Owner @123' }));
    assert.strictEqual(r.status, 400);
  });
  await check('20 mismatched confirm password rejected', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ confirmPassword: 'Other@123' }));
    assert.strictEqual(r.status, 400);
  });

  await check('21 valid form returns masked recipients and no secrets', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm());
    assert.strictEqual(r.status, 200);
    sessionId = r.body.sessionId;
    assert.ok(sessionId);
    assert.ok(r.body.emailMasked.includes('***'));
    assert.ok(r.body.phoneMasked.includes('***'));
    assert.ok(!JSON.stringify(r.body).includes('Owner@123'));
    assert.ok(!JSON.stringify(r.body).includes(captured.email[captured.email.length - 1].otp));
  });

  await check('22 session stores bcrypt hash, never plaintext password', async () => {
    const s = await AdminRegistrationSession.findOne({ sessionId });
    assert.ok(/^\$2[abxy]\$/.test(s.passwordHash));
    assert.notStrictEqual(s.passwordHash, 'Owner@123');
  });
  await check('23 session stores hashed OTPs, never plaintext', async () => {
    const s = await AdminRegistrationSession.findOne({ sessionId });
    const mail = captured.email[captured.email.length - 1];
    const smsEntry = captured.mobile[captured.mobile.length - 1];
    assert.strictEqual(s.emailOtpHash.length, 64);
    assert.strictEqual(s.mobileOtpHash.length, 64);
    assert.notStrictEqual(s.emailOtpHash, mail.otp);
    assert.notStrictEqual(s.mobileOtpHash, smsEntry.otp);
    assert.notStrictEqual(mail.otp, smsEntry.otp);
  });
  await check('24 OTP expiry 5 min and session expiry 15 min', async () => {
    const s = await AdminRegistrationSession.findOne({ sessionId });
    assert.ok(Math.abs((s.emailExpiresAt - s.lastOtpSentAt) - 5 * 60 * 1000) < 2000);
    assert.ok(Math.abs((s.expiresAt - s.createdAt) - 15 * 60 * 1000) < 2000);
  });
  await check('25 unknown sessionId rejected', async () => {
    const r = await req('POST', '/auth/setup', { sessionId: 'doesnotexist', emailOtp: '123456' });
    assert.strictEqual(r.status, 400);
  });

  const mailOtp = captured.email[captured.email.length - 1].otp;
  const smsOtp = captured.mobile[captured.mobile.length - 1].otp;
  const wrongOtp = mailOtp === '000000' ? '111111' : '000000';

  await check('26 wrong email OTP rejected and increments attempts', async () => {
    const r = await req('POST', '/auth/setup', { sessionId, emailOtp: wrongOtp });
    assert.strictEqual(r.status, 400);
    const s = await AdminRegistrationSession.findOne({ sessionId });
    assert.strictEqual(s.emailAttempts, 1);
    assert.strictEqual(await Admin.countDocuments(), 0);
  });
  await check('27 valid email OTP alone verifies email only, no admin', async () => {
    const r = await req('POST', '/auth/setup', { sessionId, emailOtp: mailOtp });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.complete, false);
    assert.strictEqual(r.body.emailVerified, true);
    assert.strictEqual(r.body.mobileVerified, false);
    assert.strictEqual(await Admin.countDocuments(), 0);
  });
  await check('28 wrong mobile OTP preserves verified email flag', async () => {
    const r = await req('POST', '/auth/setup', { sessionId, mobileOtp: wrongOtp });
    assert.strictEqual(r.status, 400);
    const s = await AdminRegistrationSession.findOne({ sessionId });
    assert.strictEqual(s.emailVerified, true);
    assert.strictEqual(s.mobileAttempts, 1);
    assert.strictEqual(await Admin.countDocuments(), 0);
  });
  await check('29 5 wrong mobile attempts block session', async () => {
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      const r = await req('POST', '/auth/setup', { sessionId, mobileOtp: wrongOtp });
      const s = await AdminRegistrationSession.findOne({ sessionId });
      statuses.push(`${r.status}/${s.mobileAttempts}/${s.status}`);
      if (r.status === 429) break;
    }
    assert.ok(statuses.includes('429/5/blocked'), `statuses=${statuses.join(', ')}`);
    const s = await AdminRegistrationSession.findOne({ sessionId });
    assert.strictEqual(s.status, 'blocked');
  });
  await AdminRegistrationSession.updateOne({ sessionId }, { $set: { status: 'verifying', mobileAttempts: 0, emailAttempts: 0 } });
  await check('30 resend before 60s cooldown rejected', async () => {
    const r = await req('POST', '/auth/setup-resend-otp', { sessionId });
    assert.strictEqual(r.status, 429);
  });

  await AdminRegistrationSession.updateOne({ sessionId }, { $set: { status: 'verifying', lastOtpSentAt: new Date(Date.now() - 61000), mobileAttempts: 0, emailAttempts: 0 } });
  const oldMail = captured.email[captured.email.length - 1].otp;
  await check('31 resend after cooldown issues new OTPs and invalidates old ones', async () => {
    const r = await req('POST', '/auth/setup-resend-otp', { sessionId });
    assert.strictEqual(r.status, 200, `body=${JSON.stringify(r.body)}`);
    const freshMail = captured.email[captured.email.length - 1].otp;
    assert.notStrictEqual(freshMail, oldMail);
    const stale = await req('POST', '/auth/setup', { sessionId, emailOtp: oldMail });
    assert.strictEqual(stale.status, 400);
  });

  await check('32 max 3 resends enforced', async () => {
    await AdminRegistrationSession.updateOne({ sessionId }, { $set: { resendCount: 3, lastOtpSentAt: new Date(Date.now() - 61000) } });
    const r = await req('POST', '/auth/setup-resend-otp', { sessionId });
    assert.strictEqual(r.status, 429);
  });
  await check('33 4th OTP request to same email in 15 min rate-limited', async () => {
    const third = await req('POST', '/auth/setup-request-otp', validForm());
    assert.strictEqual(third.status, 200);
    const fourth = await req('POST', '/auth/setup-request-otp', validForm());
    assert.strictEqual(fourth.status, 429);
  });

  await check('33b audit logs record OTP request, resend and failures', async () => {
    const actions = await AdminAuthLog.distinct('action');
    for (const a of ['setup_otp_requested', 'setup_otp_resent', 'setup_otp_failed']) {
      assert.ok(actions.includes(a), `missing ${a}`);
    }
  });

  await wipe();
  const finalReq = await req('POST', '/auth/setup-request-otp', validForm());
  assert.strictEqual(finalReq.status, 200);
  sessionId = finalReq.body.sessionId;
  const finalMail = captured.email[captured.email.length - 1].otp;
  const finalSms = captured.mobile[captured.mobile.length - 1].otp;

  await check('34 both valid OTPs create admin and issue JWT', async () => {
    const r = await req('POST', '/auth/setup', { sessionId, emailOtp: finalMail, mobileOtp: finalSms });
    assert.strictEqual(r.status, 201);
    assert.ok(r.body.token);
    assert.strictEqual(r.body.admin.email, 'owner@example.com');
    jwt.verify(r.body.token, process.env.JWT_SECRET);
  });
  await check('35 admin persisted normalized, verified, bcrypt-hashed', async () => {
    const admin = await Admin.findOne({ email: 'owner@example.com' });
    assert.ok(admin);
    assert.strictEqual(admin.phone, '+919876543210');
    assert.strictEqual(admin.role, 'admin');
    assert.strictEqual(admin.emailVerified, true);
    assert.strictEqual(admin.mobileVerified, true);
    assert.ok(/^\$2[abxy]\$/.test(admin.password));
    assert.ok(await admin.comparePassword('Owner@123'));
  });
  await check('36 setup status closes permanently', async () => {
    const r = await req('GET', '/auth/setup-status');
    assert.strictEqual(r.body.setupRequired, false);
  });
  await check('37 /auth/setup-request-otp blocked after setup', async () => {
    const r = await req('POST', '/auth/setup-request-otp', validForm({ email: 'other@example.com', phone: '9876543219' }));
    assert.strictEqual(r.status, 403);
  });
  await check('38 /auth/setup blocked on replayed session', async () => {
    const r = await req('POST', '/auth/setup', { sessionId, emailOtp: finalMail, mobileOtp: finalSms });
    assert.strictEqual(r.status, 403);
  });
  await check('39 /auth/setup-resend-otp blocked after setup', async () => {
    const r = await req('POST', '/auth/setup-resend-otp', { sessionId });
    assert.strictEqual(r.status, 403);
  });
  await check('40 admin login works with new credentials, wrong password fails', async () => {
    const ok = await req('POST', '/auth/login', { email: 'owner@example.com', password: 'Owner@123' });
    assert.strictEqual(ok.status, 200);
    assert.ok(ok.body.token);
    const bad = await req('POST', '/auth/login', { email: 'owner@example.com', password: 'Wrong@123' });
    assert.strictEqual(bad.status, 401);
  });
  await check('41 JWT grants access to protected admin routes', async () => {
    const login = await req('POST', '/auth/login', { email: 'owner@example.com', password: 'Owner@123' });
    const r = await req('GET', '/stats', undefined, login.body.token);
    assert.strictEqual(r.status, 200);
  });
  await check('42 admin_registered audit log written with masked destination', async () => {
    const log = await AdminAuthLog.findOne({ action: 'admin_registered' });
    assert.ok(log);
    assert.strictEqual(log.status, 'success');
    assert.ok(log.destinationMasked.includes('***'));
    assert.ok(log.adminId);
  });
  await check('43 deleting admin does NOT reopen setup', async () => {
    await Admin.deleteMany({});
    const r = await req('GET', '/auth/setup-status');
    assert.strictEqual(r.body.setupRequired, false);
  });
  await check('44 unique email/phone indexes enforced on Admin', async () => {
    const indexes = await Admin.collection.indexes();
    assert.ok(indexes.some((i) => i.key.email === 1 && i.unique));
    assert.ok(indexes.some((i) => i.key.phone === 1 && i.unique));
  });

  console.log(`\nSETUP TEST SUMMARY: ${pass} passed, ${fail} failed (DB: ${testDbName})`);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
  process.exit(fail ? 1 : 0);
})().catch(async (err) => {
  console.error('TEST HARNESS ERROR:', err);
  try { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});
