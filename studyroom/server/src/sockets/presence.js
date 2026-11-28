// In-memory "who is online" per room.  code -> Map(userId -> { name, sockets:Set })
const rooms = new Map();

exports.join = (code, user, socketId) => {
  if (!rooms.has(code)) rooms.set(code, new Map());
  const room = rooms.get(code);
  const id = String(user._id);
  if (!room.has(id)) room.set(id, { name: user.name, sockets: new Set() });
  room.get(id).sockets.add(socketId);
};

exports.leave = (code, userId, socketId) => {
  const room = rooms.get(code);
  if (!room) return;
  const entry = room.get(String(userId));
  if (!entry) return;
  entry.sockets.delete(socketId);
  if (entry.sockets.size === 0) room.delete(String(userId)); // same user in 2 tabs stays online
  if (room.size === 0) rooms.delete(code);
};

exports.list = (code) =>
  [...(rooms.get(code) || new Map())].map(([id, v]) => ({ id, name: v.name }));

exports.onlineIds = (code) => [...(rooms.get(code)?.keys() || [])];
