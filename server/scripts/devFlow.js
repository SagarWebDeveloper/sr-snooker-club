require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
process.env.DEV_OTP_PREVIEW = '1';

const { cleanup } = require('./devCleanup');

cleanup()
  .then(() => {
    console.log('\n[DEV MODE] DEV_OTP_PREVIEW=1 - OTP previews enabled (no real SMTP/SMS).');
    console.log('[DEV MODE] Create owner via: node scripts/createOwner.js --name "Owner" --email owner@example.com --phone 9876543210 --password Owner@123');
    console.log('[DEV MODE] Set access key via: node scripts/setAdminAccessKey.js "your-secret-key"');
    console.log('[DEV MODE] Then open /admin/login and enter the secret key.\n');
    require('../index');
  })
  .catch((err) => {
    console.error('Dev flow failed:', err.message);
    process.exit(1);
  });
