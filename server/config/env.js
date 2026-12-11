const dotenv = require('dotenv');

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '');

if (isProduction) {
  const missing = [];
  if (!process.env.MONGODB_URI) missing.push('MONGODB_URI');
  if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');
  if (!process.env.CLIENT_URL) missing.push('CLIENT_URL');

  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(', ')}`
    );
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProduction,
  isTest,
  mongodbUri:
    process.env.MONGODB_URI ||
    (isProduction ? '' : 'mongodb://127.0.0.1:27017/devflow'),
  jwtSecret:
    process.env.JWT_SECRET ||
    (isProduction
      ? ''
      : isTest
      ? 'devflow_test_jwt_secret_key_for_automated_tests'
      : 'devflow_local_dev_secret_change_in_production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: (process.env.CLIENT_URL || (isProduction ? '' : 'http://localhost:5173'))
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean),
};

module.exports = env;
