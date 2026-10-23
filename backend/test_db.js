const { pool } = require('./src/config/db');

async function main() {
  try {
    const [rows] = await pool.query('DESCRIBE `user`');
    console.log('COLUMNS:', JSON.stringify(rows.map(r => r.Field)));
  } catch (err) {
    console.error('ERROR:', err.message);
  } finally {
    await pool.end();
  }
}
main();
