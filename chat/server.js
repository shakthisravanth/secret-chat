/**
 * Simple real-time chat server
 * Uses Express + Socket.io. Rooms are keyed by 4-digit OTP.
 * Messages expire after 30 minutes (1800000 ms).
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// Serve static files from current directory (index.html, style.css, script.js)
app.use(express.static(__dirname));

const io = new Server(server);

// In-memory store: roomId (OTP) -> array of { id, text, senderName, timestamp }
const roomMessages = {};
const MESSAGE_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Remove messages older than MESSAGE_EXPIRY_MS from a room's history
 */
function pruneExpiredMessages(roomId) {
  if (!roomMessages[roomId]) return;
  const now = Date.now();
  roomMessages[roomId] = roomMessages[roomId].filter(
    (m) => now - m.timestamp < MESSAGE_EXPIRY_MS
  );
}

/**
 * Periodic cleanup: prune expired messages in all rooms and notify clients
 */
function runExpiryJob() {
  const now = Date.now();
  Object.keys(roomMessages).forEach((roomId) => {
    const before = roomMessages[roomId].length;
    roomMessages[roomId] = roomMessages[roomId].filter(
      (m) => now - m.timestamp < MESSAGE_EXPIRY_MS
    );
    const after = roomMessages[roomId].length;
    if (before !== after) {
      io.to(roomId).emit('messages pruned', { roomId, messages: roomMessages[roomId] });
    }
  });
}
setInterval(runExpiryJob, 60 * 1000); // every 1 minute

io.on('connection', (socket) => {
  /**
   * Join a room by OTP. Room ID is the 4-digit OTP string.
   */
  socket.on('join', (data) => {
    const { name, roomId } = data;
    if (!name || !roomId) return;
    if (socket.roomId) socket.leave(socket.roomId);
    socket.roomId = roomId;
    socket.senderName = name;
    socket.join(roomId);

    if (!roomMessages[roomId]) roomMessages[roomId] = [];
    pruneExpiredMessages(roomId);

    // Send current message history to the joining client
    socket.emit('message history', roomMessages[roomId]);

    // Notify others in room
    socket.to(roomId).emit('user joined', { name });
  });

  /**
   * New chat message. Store with timestamp and broadcast to room.
   */
  socket.on('leave', () => {
    if (socket.roomId) {
      socket.leave(socket.roomId);
      socket.roomId = null;
      socket.senderName = null;
    }
  });

  socket.on('chat message', (data) => {
    const { text, senderName, roomId } = data;
    if (!text || !senderName || !roomId) return;

    const message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      text: text.trim(),
      senderName,
      timestamp: Date.now(),
    };

    if (!roomMessages[roomId]) roomMessages[roomId] = [];
    roomMessages[roomId].push(message);
    pruneExpiredMessages(roomId);

    io.to(roomId).emit('chat message', message);
  });

  socket.on('disconnect', () => {
    if (socket.roomId && socket.senderName) {
      socket.to(socket.roomId).emit('user left', { name: socket.senderName });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});
