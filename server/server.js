const mongoose = require('mongoose');
const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');

let server;

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down DevFlow server gracefully...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error.message);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    await connectDB();
    server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`DevFlow server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start DevFlow server:', error.message);
    process.exit(1);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

startServer();
