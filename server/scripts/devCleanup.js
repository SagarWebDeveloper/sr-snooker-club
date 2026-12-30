require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const dns = require('dns');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const AdminSetupState = require('../models/AdminSetupState');
const AdminRegistrationSession = require('../models/AdminRegistrationSession');
const AdminAuthLog = require('../models/AdminAuthLog');
const PasswordResetOtp = require('../models/PasswordResetOtp');
const devOtp = require('../services/devOtp');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

function dbName() {
  const uriName = (process.env.MONGO_URI || '').match(/\/([^/?]+)(\?.*)?$/);
  return mongoose.connection.name || (uriName ? uriName[1] : '');
}

async function cleanup() {
  const name = dbName();
  if (/prod|live|main/i.test(name)) {
    throw new Error(`Refusing to clean production database "${name}"`);
  }
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGO_URI);
  }
  const result = await Promise.all([
    Admin.deleteMany({}),
    AdminSetupState.deleteMany({}),
    AdminRegistrationSession.deleteMany({}),
    AdminAuthLog.deleteMany({}),
    PasswordResetOtp.deleteMany({})
  ]);
  devOtp.clear();
  console.log(`[DEV CLEANUP] DB: ${name} | removed admins=${result[0].deletedCount}, setupState=${result[1].deletedCount}, setupSessions=${result[2].deletedCount}, authLogs=${result[3].deletedCount}, resetOtps=${result[4].deletedCount}`);
  console.log('[DEV CLEANUP] Branches, players and enquiries untouched; .dev-otps.json cleared. Setup is open again.');
  return result;
}

if (require.main === module) {
  cleanup()
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Dev cleanup failed:', err.message);
      process.exit(1);
    });
}

module.exports = { cleanup };
