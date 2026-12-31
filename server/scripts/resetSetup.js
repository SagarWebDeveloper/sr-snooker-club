require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const dns = require('dns');
const mongoose = require('mongoose');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

(async () => {
  console.log('resetSetup.js is deprecated: public admin setup has been removed.');
  console.log('Use scripts/createOwner.js to create owner and scripts/setAdminAccessKey.js for access key.');
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
