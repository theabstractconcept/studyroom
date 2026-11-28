const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signAccess, signRefresh, hashToken } = require('../utils/tokens');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// Issues a new token pair and stores the hash of the refresh token
const issueTokens = async (user) => {
  const accessToken = signAccess(user);
  const refreshToken = signRefresh(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: hashToken(refreshToken) });
  return { accessToken, refreshToken };
};

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const user = await User.create({ name, email, password, role: role === 'host' ? 'host' : 'member' });
  const tokens = await issueTokens(user);
  res.status(201).json({ success: true, user: publicUser(user), ...tokens });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email and password are required', 400);
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new AppError('Invalid email or password', 401);
  const tokens = await issueTokens(user);
  res.json({ success: true, user: publicUser(user), ...tokens });
});

// POST /api/auth/refresh  (rotates the refresh token)
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new AppError('Refresh token required', 400);
  const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(payload.id).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new AppError('Refresh token is no longer valid', 401);
  }
  const tokens = await issueTokens(user);
  res.json({ success: true, user: publicUser(user), ...tokens });
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: { refreshTokenHash: 1 } });
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
exports.me = (req, res) => res.json({ success: true, user: publicUser(req.user) });
