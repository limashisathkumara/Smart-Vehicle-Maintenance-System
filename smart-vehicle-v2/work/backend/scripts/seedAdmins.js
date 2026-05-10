// backend/scripts/seedAdmins.js
// Run once: node scripts/seedAdmins.js
// Creates the 5 fixed system admin accounts if they don't already exist.

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcrypt');
const mysql  = require('mysql2/promise');

const ADMINS = [
  { name: 'Saman Admin',   email: 'samanadmin@gmail.com',   password: 'Admin@12345' },
  { name: 'Ruwan Admin',   email: 'ruwanadmin@gmail.com',   password: 'Admin@12345' },
  { name: 'Nimal Admin',   email: 'nimaladmin@gmail.com',   password: 'Admin@12345' },
  { name: 'Kasun Admin',   email: 'kasunadmin@gmail.com',   password: 'Admin@12345' },
  { name: 'Admin Manager', email: 'adminmanager@gmail.com', password: 'Admin@12345' },
];

async function seed() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host:     process.env.DB_HOST     || 'localhost',
      port:     parseInt(process.env.DB_PORT || '3306'),
      user:     process.env.DB_USER     || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME     || 'smart_vehicle_db',
    });

    console.log('\n🌱  Seeding system admin accounts...\n');

    for (const admin of ADMINS) {
      const [existing] = await conn.execute(
        'SELECT id, role FROM users WHERE email = ?',
        [admin.email]
      );

      if (existing.length) {
        const u = existing[0];
        if (u.role !== 'system_admin') {
          console.log(`⚠️   ${admin.email} exists but has role "${u.role}" — skipping (manual fix needed).`);
        } else {
          console.log(`✅  ${admin.email} already exists — skipped.`);
        }
        continue;
      }

      const hash = await bcrypt.hash(admin.password, 12);
      await conn.execute(
        `INSERT INTO users (name, email, password, role, is_verified, status, auth_provider)
         VALUES (?, ?, ?, 'system_admin', TRUE, 'approved', 'local')`,
        [admin.name, admin.email, hash]
      );
      console.log(`✅  Created: ${admin.name} <${admin.email}>`);
    }

    console.log('\n🎉  Seeding complete!\n');
    console.log('Admin login credentials:');
    ADMINS.forEach(a => console.log(`   ${a.email}  /  ${a.password}`));
    console.log('\n⚠️  Change passwords after first login!\n');
  } catch (err) {
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

seed();
