const app = require('./src/app');
const { testConnection } = require('./src/config/db');
const dotenv = require('dotenv');

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  console.log('Checking database connection...');
  const isDbConnected = await testConnection();
  if (!isDbConnected) {
    console.warn(
      'Warning: Unable to connect to MySQL database. Please ensure MySQL server is running and run `npm run db:init`.'
    );
  }

  const server = app.listen(PORT, () => {
    console.log(`\n Lost and Found Backend Server is running!`);
    console.log(`URL: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/api/health`);
    console.log(`Uploads served at: http://localhost:${PORT}/uploads/\n`);
  });

  const handleShutdown = () => {
    console.log('\nGracefully shutting down server...');
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);
}

startServer();