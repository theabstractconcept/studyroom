require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const registerSockets = require('./src/sockets');
const timerService = require('./src/services/timerService');

const start = async () => {
  await connectDB();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
  app.set('io', io); // controllers reach Socket.IO through req.app.get('io')
  registerSockets(io);
  await timerService.recover(io);
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`StudyRoom API running on port ${port}`));
};

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
