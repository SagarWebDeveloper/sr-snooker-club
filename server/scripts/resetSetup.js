require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const dns = require('dns');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const AdminSetupState = require('../models/AdminSetupState');
const AdminRegistrationSession = require('../models/AdminRegistrationSession');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

(async () => {
  if (process.argv[2] !== '--confirm-reset' || process.env.ALLOW_DEV_SETUP_RESET !== '1') {
    console.error('Refusing to reset. Run with: ALLOW_DEV_SETUP_RESET=1 node scripts/resetSetup.js --confirm-reset');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const dbName = mongoose.connection.name;
  if (/prod|live|main/i.test(dbName)) {
    console.error(`Refusing to reset database "${dbName}".`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const admins = await Admin.countDocuments();
  const state = await AdminSetupState.findById('singleton');
  console.log(`Database: ${dbName} | Admins: ${admins} | SetupCompleted: ${state ? state.setupCompleted : false}`);

  await Promise.all([
    Admin.deleteMany({}),
    AdminSetupState.deleteMany({}),
    AdminRegistrationSession.deleteMany({})
  ]);
  console.log('Setup reset complete. Branches, players, enquiries and audit logs were preserved.');
  console.log('Restart the server and visit /admin/setup to create the owner account.');
  await mongoose.disconnect();
})().catch((err) => {
  console.error('Reset failed:', err.message);
  process.exit(1);
});
