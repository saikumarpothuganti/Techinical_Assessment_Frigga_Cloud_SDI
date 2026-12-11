const mongoose = require('mongoose');
const env = require('./env');

const sanitizeConnectionError = (message = '') =>
  message.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***:***@');

const connectDB = async (uri = env.mongodbUri) => {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured.');
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    if (!env.isTest) {
      console.log(`MongoDB connected: ${conn.connection.host}`);
    }
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${sanitizeConnectionError(error.message)}`);
    throw error;
  }
};

module.exports = connectDB;
