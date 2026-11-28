const Room = require('../models/Room');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Loads the room from :code and makes sure the caller is a member of it
exports.loadRoom = asyncHandler(async (req, res, next) => {
  const room = await Room.findOne({ code: req.params.code.toUpperCase() })
    .populate('host', 'name')
    .populate('members.user', 'name role');
  if (!room) throw new AppError('Room not found', 404);
  const isMember = room.members.some((m) => m.user && m.user._id.equals(req.user._id));
  if (!isMember) throw new AppError('You are not a member of this room', 403);
  req.room = room;
  next();
});

// Resource-level check: only THIS room's host (on top of the host role)
exports.requireRoomHost = (req, res, next) => {
  if (!req.room.host._id.equals(req.user._id)) {
    return next(new AppError('Only the host of this room can do this', 403));
  }
  next();
};
