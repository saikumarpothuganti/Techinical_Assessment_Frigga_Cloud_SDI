const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');

const startServer = async () => {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`DevFlow server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start DevFlow server:', error.message);
    process.exit(1);
  }
};

startServer();
