// backend/scripts/testEmail.js
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { testEmailConnection } = require('../src/utils/emailService');

testEmailConnection().then(ok => {
  if (ok) {
    console.log('\n✅  Email is configured correctly. OTPs will be sent.\n');
    process.exit(0);
  } else {
    console.log('\n❌  Email is NOT working. Fix SMTP_USER and SMTP_PASS in .env\n');
    process.exit(1);
  }
});
