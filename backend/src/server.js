require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const messageRoutes = require('./routes/messageRoutes');
const { attachSocketHandlers } = require('./socket/socketHandler');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const PORT = process.env.PORT || 5000;
const CORS_ORIGIN = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Make io accessible to REST controllers (so POST /api/messages can broadcast too)
app.set('io', io);

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok', uptime: process.uptime() });
});

app.use('/api/messages', messageRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

attachSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`Chat server listening on http://localhost:${PORT}`);
  console.log(`Allowed CORS origins: ${CORS_ORIGIN.join(', ')}`);
});

// Guard against the process dying silently on unexpected errors
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});
