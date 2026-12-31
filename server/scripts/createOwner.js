require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const dns = require('dns');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { validateFullName, validateEmail, validateIndianMobile, validatePassword } = require('../services/validation');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] || '') : '';
}

(async () => {
  const name = arg('name') || process.env.OWNER_NAME || 'Owner';
  const email = arg('email') || process.env.OWNER_EMAIL || process.env.ADMIN_EMAIL || '';
  const phone = arg('phone') || process.env.OWNER_PHONE || process.env.ADMIN_PHONE || '';
  const password = arg('password') || process.env.OWNER_PASSWORD || process.env.ADMIN_PASSWORD || '';

  const nameV = validateFullName(name);
  if (nameV.error) throw new Error(nameV.error);
  const emailV = validateEmail(email);
  if (emailV.error) throw new Error(emailV.error);
  const phoneV = validateIndianMobile(phone);
  if (phoneV.error) throw new Error(phoneV.error);
  const passV = validatePassword(password, password);
  if (passV.error) throw new Error(passV.error);

  await mongoose.connect(process.env.MONGO_URI);
  const existing = await Admin.findOne().sort({ createdAt: 1 });
  if (existing) {
    console.error(`Owner/admin already exists (${existing.email}). No new admin created.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const admin = await Admin.create({
    name: nameV.value,
    email: emailV.value,
    phone: phoneV.value,
    password: password,
    role: 'admin',
    emailVerified: true,
    mobileVerified: true
  });
  console.log(`Owner admin created: ${admin.email}`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
