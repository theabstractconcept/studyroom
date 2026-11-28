const Room = require('../models/Room');
const StudySession = require('../models/StudySession');
const AppError = require('../utils/AppError');
const presence = require('../sockets/presence');

const timeouts = new Map(); // roomId -> Timeout

// Ends the timer (completed = true when it ran out, false when the host stopped it).
// findOneAndUpdate on status:'running' makes this safe to call twice.
async function finish(io, roomId, completed) {
  const room = await Room.findOneAndUpdate(
    { _id: roomId, 'timer.status': 'running' },
    { $set: { 'timer.status': 'idle' } },
    { new: false } // returns the document as it was, still holding startedAt/durationMin
  );
  if (!room) throw new AppError('No timer is running in this room', 409);

  clearTimeout(timeouts.get(String(roomId)));
  timeouts.delete(String(roomId));

  const endedAt = new Date();
  const elapsedMin = Math.min((endedAt - room.timer.startedAt) / 60000, room.timer.durationMin);

  // Everyone who is online in the room right now gets a StudySession record
  const docs = presence.onlineIds(room.code).map((uid) => ({
    user: uid,
    room: room._id,
    topic: room.members.find((m) => String(m.user) === uid)?.studying || '',
    durationMin: Math.round(elapsedMin * 100) / 100,
    startedAt: room.timer.startedAt,
    endedAt,
    completed,
  }));
  if (docs.length) await StudySession.insertMany(docs);

  io.to(room.code).emit('timer:finished', { completed });
  io.to(room.code).emit('leaderboard:refresh');
}

const schedule = (io, roomId, ms) =>
  timeouts.set(
    String(roomId),
    setTimeout(() => finish(io, roomId, true).catch(() => {}), ms)
  );

exports.finish = finish;

exports.start = async (io, room, minutes) => {
  const startedAt = new Date();
  const endsAt = new Date(startedAt.getTime() + minutes * 60000);
  const updated = await Room.findOneAndUpdate(
    { _id: room._id, 'timer.status': { $ne: 'running' } },
    { $set: { timer: { status: 'running', startedAt, endsAt, durationMin: minutes } } },
    { new: true }
  );
  if (!updated) throw new AppError('A timer is already running', 409);
  schedule(io, room._id, minutes * 60000);
  // The SERVER sends the end time, so every client counts down to the same moment
  io.to(room.code).emit('timer:started', { startedAt, endsAt, durationMin: minutes, serverNow: Date.now() });
};

// After a server restart, re-arm timers that were still running
exports.recover = async (io) => {
  const running = await Room.find({ 'timer.status': 'running' }).select('timer');
  for (const r of running) {
    const left = r.timer.endsAt - Date.now();
    if (left <= 0) await finish(io, r._id, true).catch(() => {});
    else schedule(io, r._id, left);
  }
};
