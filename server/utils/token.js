const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signToken = (userId) => {
  return jwt.sign({ id: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

const getCookieOptions = () => {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
};

const sendAuthCookie = (res, token) => {
  res.cookie('token', token, getCookieOptions());
};

const clearAuthCookie = (res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });
};

module.exports = {
  signToken,
  sendAuthCookie,
  clearAuthCookie,
};
