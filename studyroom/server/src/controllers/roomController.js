const crypto = require('crypto');
const Room = require('../models/Room');
const StudySession = require('../models/StudySession');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const timerService = require('../services/timerService');

const MAX_MEMBERS = 30;

// Short, unguessable room code using Node's crypto module
const generateCode = async () => {
  for (let i = 0; i < 5; i++) {
    const code = crypto.randomBytes(3).toString('hex').toUpperCase(); // e.g. "A3F09C"
    if (!(await Room.exists({ code }))) return code;
  }
  throw new AppError('Could not generate a room code, try again', 500);
};

const formatRoom = (room) => ({
  id: room._id,
  name: room.name,
  code: room.code,
  host: { id: room.host._id, name: room.host.name },
  members: room.members.map((m) => ({ id: m.user._id, name: m.user.name, studying: m.studying })),
  timer: room.timer,
  messages: room.messages,
  serverNow: Date.now(),
});

// POST /api/rooms   (host only)
exports.createRoom = asyncHandler(async (req, res) => {
  const room = await Room.create({
    name: req.body.name,
    code: await generateCode(),
    host: req.user._id,
    members: [{ user: req.user._id }],
  });
  res.status(201).json({ success: true, room: { id: room._id, name: room.name, code: room.code } });
});

// POST /api/rooms/join
exports.joinRoom = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) throw new AppError('Room code is required', 400);
  const room = await Room.findOne({ code });
  if (!room) throw new AppError('No room with that code', 404);
  if (!room.members.some((m) => m.user.equals(req.user._id))) {
    if (room.members.length >= MAX_MEMBERS) throw new AppError('Room is full', 409);
    room.members.push({ user: req.user._id });
    await room.save();
  }
  res.json({ success: true, room: { id: room._id, name: room.name, code: room.code } });
});

// GET /api/rooms/mine
exports.myRooms = asyncHandler(async (req, res) => {
  const rooms = await Room.find({ 'members.user': req.user._id })
    .select('name code host timer.status members')
    .populate('host', 'name')
    .sort({ updatedAt: -1 });
  res.json({
    success: true,
    rooms: rooms.map((r) => ({
      id: r._id, name: r.name, code: r.code, host: r.host.name,
      memberCount: r.members.length, running: r.timer.status === 'running',
      isHost: r.host._id.equals(req.user._id),
    })),
  });
});

// GET /api/rooms/:code
exports.getRoom = (req, res) => res.json({ success: true, room: formatRoom(req.room) });

// PATCH /api/rooms/:code/studying   { studying }
exports.setStudying = asyncHandler(async (req, res) => {
  const studying = String(req.body.studying ?? '').trim().slice(0, 100);
  await Room.updateOne(
    { _id: req.room._id, 'members.user': req.user._id },
    { $set: { 'members.$.studying': studying } }
  );
  req.app.get('io').to(req.room.code).emit('member:studying', { userId: req.user._id, studying });
  res.json({ success: true, studying });
});

// POST /api/rooms/:code/timer/start   (host only)  { minutes }
exports.startTimer = asyncHandler(async (req, res) => {
  const minutes = Number(req.body.minutes ?? 25);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    throw new AppError('Minutes must be a whole number from 1 to 180', 400);
  }
  await timerService.start(req.app.get('io'), req.room, minutes);
  res.json({ success: true, message: 'Timer started' });
});

// POST /api/rooms/:code/timer/stop   (host only)
exports.stopTimer = asyncHandler(async (req, res) => {
  await timerService.finish(req.app.get('io'), req.room._id, false);
  res.json({ success: true, message: 'Timer stopped' });
});

// DELETE /api/rooms/:code/members/:userId   (host only)
exports.removeMember = asyncHandler(async (req, res) => {
  if (req.room.host._id.equals(req.params.userId)) throw new AppError('The host cannot be removed', 400);
  await Room.updateOne({ _id: req.room._id }, { $pull: { members: { user: req.params.userId } } });
  req.app.get('io').to(req.room.code).emit('member:removed', { userId: req.params.userId });
  res.json({ success: true });
});

// GET /api/rooms/:code/leaderboard  -> weekly focus hours (AGGREGATION PIPELINE)
exports.leaderboard = asyncHandler(async (req, res) => {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - ((since.getDay() + 6) % 7)); // this week's Monday

  const board = await StudySession.aggregate([
    { $match: { room: req.room._id, endedAt: { $gte: since } } },
    { $group: { _id: '$user', totalMin: { $sum: '$durationMin' }, sessions: { $sum: 1 } } },
    { $sort: { totalMin: -1 } },
    { $limit: 20 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } },
    { $unwind: '$u' },
    { $project: { _id: 0, userId: '$_id', name: '$u.name', sessions: 1, hours: { $round: [{ $divide: ['$totalMin', 60] }, 2] } } },
  ]);
  res.json({ success: true, since, leaderboard: board });
});
