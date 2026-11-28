const jwt = require('jsonwebtoken');
const crypto = require('crypto');

exports.signAccess = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_EXPIRES || '15m',
  });

exports.signRefresh = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.REFRESH_EXPIRES || '7d',
  });

// Refresh tokens are stored hashed, so a database leak does not expose live tokens
exports.hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
