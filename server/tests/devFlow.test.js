require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
process.env.DEV_OTP_PREVIEW = '1';
const assert = require('assert');
const dns = require('dns');
const express = require('express');
const mongoose = require('mongoose');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

const devOtp = require('../services/devOtp');
const routes = require('../routes');
const ensureIndexes = require('../services/setup').ensureIndexes;
const Admin = require('../models/Admin');
const AdminAuthLog = require('../models/AdminAuthLog');
const { cleanup } = require('../scripts/devCleanup');

const uri = process.env.MONGO_URI;
const testDb = `sr_snooker_devflow_test_${process.pid}`;
const testUri = uri.replace(/\/[^/?]+(\?.*)?$/, `/${testDb}$1`);

(async () => {
  const origUri = process.env.MONGO_URI;
  process.env.MONGO_URI = testUri;
  await mongoose.connect(testUri);
  await ensureIndexes();
  await cleanup();

  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use('/api', routes);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (method, url, body) => {
    const res = await fetch(`${base}${url}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };

  const form = {
    name: 'Dev Tester',
    email: 'dev@example.com',
    phone: '9812345678',
    password: 'DevTest@123',
    confirmPassword: 'DevTest@123'
  };

  const status = await call('GET', '/auth/setup-status');
  assert.strictEqual(status.body.setupRequired, true);

  const r = await call('POST', '/auth/setup-request-otp', form);
  assert.strictEqual(r.status, 200, JSON.stringify(r.body));

  const preview = await call('GET', '/auth/dev-otps');
  assert.strictEqual(preview.status, 200);
  assert.strictEqual(preview.body.devPreview, true);
  assert.ok(preview.body.email && preview.body.mobile);
  assert.strictEqual(preview.body.email.to, form.email);
  assert.strictEqual(preview.body.mobile.to, '+919812345678');
  console.log('PASS dev preview exposes email + mobile OTPs without SMTP/SMS');

  const verify = await call('POST', '/auth/setup', {
    sessionId: r.body.sessionId,
    emailOtp: preview.body.email.otp,
    mobileOtp: preview.body.mobile.otp
  });
  assert.strictEqual(verify.status, 201, JSON.stringify(verify.body));
  assert.ok(verify.body.token);
  console.log('PASS full setup completed using preview OTPs');

  const closed = await call('GET', '/auth/setup-status');
  assert.strictEqual(closed.body.setupRequired, false);
  console.log('PASS setup closed after creation');

  await cleanup();
  const reopened = await call('GET', '/auth/setup-status');
  assert.strictEqual(reopened.body.setupRequired, true);
  assert.strictEqual(await Admin.countDocuments(), 0);
  assert.strictEqual(await AdminAuthLog.countDocuments(), 0);
  assert.strictEqual(devOtp.latest().length, 0);
  console.log('PASS devCleanup removed all personal data and reopened setup');

  console.log('\nDEV FLOW TEST: ALL PASS');
  await new Promise((resolve) => server.close(resolve));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  process.env.MONGO_URI = origUri;
})().catch(async (err) => {
  console.error('DEV FLOW TEST FAILED:', err);
  try {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  } catch (_) {}
  process.exit(1);
});
