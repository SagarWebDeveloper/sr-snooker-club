require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
process.env.DEV_OTP_PREVIEW = '1';

const { cleanup } = require('./devCleanup');

cleanup()
  .then(() => {
    console.log('\n[DEV MODE] DEV_OTP_PREVIEW=1 — OTPs are shown in the UI and server console, NOT sent via SMTP/SMS.');
    console.log('[DEV MODE] Open http://localhost:' + (process.env.PORT || 5000) + ' -> Admin Login -> Create Owner Account');
    console.log('[DEV MODE] When finished, run: node scripts/devCleanup.js to remove all your personal test data.\n');
    require('../index');
  })
  .catch((err) => {
    console.error('Dev flow failed:', err.message);
    process.exit(1);
  });
