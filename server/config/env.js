const dotenv = require('dotenv');

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/devflow',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest ? 'devflow_test_jwt_secret_key_for_automated_tests' : 'devflow_local_dev_secret_change_in_production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

if (env.isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
}

module.exports = env;
