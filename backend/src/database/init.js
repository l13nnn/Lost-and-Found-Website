const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = parseInt(process.env.DB_PORT || '3306', 10);
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'lost_and_found_db';

const ADMIN_NAME = process.env.ADMIN_DEFAULT_NAME || 'Administrator Lost & Found';
const ADMIN_EMAIL = process.env.ADMIN_DEFAULT_EMAIL || 'admin@triratna.sch.id';
const ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin123';

async function initDatabase() {
  console.log('🚀 Starting Database Initialization...');

  let connection;
  try {
    connection = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD
    });

    console.log(`Creating database '${DB_NAME}' if it does not exist...`);
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.end();

    connection = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      multipleStatements: true
    });

    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log('Executing schema definitions...');
    await connection.query(schemaSql);
    console.log('Tables created/verified successfully.');

    console.log('Seeding roles...');
    const roles = ['admin', 'user'];
    for (const roleName of roles) {
      const [existing] = await connection.query(
        'SELECT * FROM `role` WHERE `nama_role` = ?',
        [roleName]
      );
      if (existing.length === 0) {
        await connection.query(
          'INSERT INTO `role` (`nama_role`) VALUES (?)',
          [roleName]
        );
        console.log(`   + Role '${roleName}' seeded.`);
      } else {
        console.log(`   - Role '${roleName}' already exists.`);
      }
    }

    console.log('Seeding default admin account...');
    const [adminRole] = await connection.query(
      'SELECT id_role FROM `role` WHERE `nama_role` = "admin"'
    );
    const adminRoleId = adminRole[0].id_role;

    const [existingAdmin] = await connection.query(
      'SELECT id_user FROM `user` WHERE `email` = ?',
      [ADMIN_EMAIL]
    );

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

    if (existingAdmin.length === 0) {
      await connection.query(
        'INSERT INTO `user` (`id_role`, `nama_lengkap`, `email`, `password`) VALUES (?, ?, ?, ?)',
        [adminRoleId, ADMIN_NAME, ADMIN_EMAIL, hashedPassword]
      );
      console.log(`   + Admin user '${ADMIN_EMAIL}' created successfully.`);
    } else {
      await connection.query(
        'UPDATE `user` SET `password` = ?, `nama_lengkap` = ?, `id_role` = ? WHERE `email` = ?',
        [hashedPassword, ADMIN_NAME, adminRoleId, ADMIN_EMAIL]
      );
      console.log(`Admin user '${ADMIN_EMAIL}' password and info updated successfully.`);
    }

    console.log('\nDatabase initialization completed successfully!\n');
  } catch (error) {
    console.error('Error during database initialization:', error.message);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  initDatabase();
}

module.exports = initDatabase;