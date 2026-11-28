const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Room = require('../models/Room');
const presence = require('./presence');

module.exports = (io) => {
  // Authenticate every socket with the same JWT access token used by REST
  io.use(async (socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth?.token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(payload.id).select('name role');
      if (!user) throw new Error('no user');
      socket.user = user;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const joined = new Set();

    const leaveRoom = (code) => {
      if (!joined.has(code)) return;
      joined.delete(code);
      socket.leave(code);
      presence.leave(code, socket.user._id, socket.id);
      io.to(code).emit('presence:update', presence.list(code));
    };

    // Join a socket.io ROOM named by the room code (only if the user is a member)
    socket.on('room:join', async (code, ack) => {
      code = String(code || '').toUpperCase();
      const room = await Room.findOne({ code, 'members.user': socket.user._id }).select('code');
      if (!room) return ack?.({ ok: false, error: 'You are not a member of this room' });
      socket.join(code);
      joined.add(code);
      presence.join(code, socket.user, socket.id);
      io.to(code).emit('presence:update', presence.list(code));
      ack?.({ ok: true });
    });

    socket.on('room:leave', leaveRoom);

    socket.on('chat:send', async ({ code, text } = {}) => {
      code = String(code || '').toUpperCase();
      text = String(text || '').trim().slice(0, 300);
      if (!text || !joined.has(code)) return;
      const msg = { user: socket.user._id, name: socket.user.name, text, createdAt: new Date() };
      // keep only the last 50 messages in the document
      await Room.updateOne({ code }, { $push: { messages: { $each: [msg], $slice: -50 } } });
      io.to(code).emit('chat:message', msg);
    });

    socket.on('disconnect', () => [...joined].forEach(leaveRoom));
  });
};
