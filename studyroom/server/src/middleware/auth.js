const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Authentication: valid access token required
exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new AppError('Not logged in', 401);
  const payload = jwt.verify(header.split(' ')[1], process.env.JWT_ACCESS_SECRET);
  const user = await User.findById(payload.id);
  if (!user) throw new AppError('User no longer exists', 401);
  req.user = user;
  next();
});

// Authorization (RBAC): allow only listed roles
exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError(`Role "${req.user.role}" is not allowed to do this`, 403));
  }
  next();
};
