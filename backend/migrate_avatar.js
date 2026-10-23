const { pool } = require('./src/config/db');

async function main() {
  try {
    const [cols] = await pool.query('DESCRIBE `user`');
    const hasFoto = cols.some(c => c.Field === 'foto_profil');
    if (!hasFoto) {
      await pool.query('ALTER TABLE `user` ADD COLUMN `foto_profil` LONGTEXT NULL AFTER `nama_lengkap`');
      console.log('Successfully added `foto_profil` column to `user` table.');
    } else {
      console.log('Column `foto_profil` already exists.');
    }
  } catch (err) {
    console.error('Migration error:', err.message);
  } finally {
    await pool.end();
  }
}
main();
