require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const dns = require('dns');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const AdminAccess = require('../models/AdminAccess');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

(async () => {
  const [, , keyArg] = process.argv;
  const key = (keyArg || process.env.ADMIN_ACCESS_KEY || '').trim();
  if (!key) {
    console.error('Usage: node scripts/setAdminAccessKey.js "<secret-key>"');
    console.error('   or: set ADMIN_ACCESS_KEY in server/.env then run: node scripts/setAdminAccessKey.js');
    process.exit(1);
  }
  if (key.length < 8) {
    console.error('Access key must be at least 8 characters.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const admin = await Admin.findOne().sort({ createdAt: 1 }).select('_id email name').lean();
  if (!admin) {
    console.error('No admin/owner account found. Create the owner account in DB first (seed/script), then set the access key.');
    await mongoose.disconnect();
    process.exit(1);
  }

  await AdminAccess.setKey(key);
  console.log(`Admin access key set. Owner: ${admin.email || admin.name || admin._id}`);
  console.log('Share this key only with the owner. /admin/login will require it.');
  await mongoose.disconnect();
})().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
