const messageModel = require('../models/messageModel');

const OFFLINE_GRACE_MS = parseInt(process.env.OFFLINE_GRACE_MS, 10) || 5000;

/**
 * In-memory presence tracking.
 * username -> { sockets: Set<socketId>, offlineTimer: Timeout | null }
 *
 * A user can have multiple tabs/sockets open; they only go "offline" once
 * their LAST socket disconnects and stays disconnected past the grace period
 * (this avoids flicker on a page refresh, which briefly disconnects/reconnects).
 */
const presence = new Map();

function getOnlineUsernames() {
  return Array.from(presence.keys());
}

function attachSocketHandlers(io) {
  io.on('connection', (socket) => {
    let currentUsername = null;

    socket.on('user:join', (username, ack) => {
      try {
        if (!username || typeof username !== 'string' || !username.trim()) {
          if (typeof ack === 'function') ack({ success: false, error: 'Username is required' });
          return;
        }
        currentUsername = username.trim().slice(0, 40);
        socket.data.username = currentUsername;

        let entry = presence.get(currentUsername);
        if (!entry) {
          entry = { sockets: new Set(), offlineTimer: null };
          presence.set(currentUsername, entry);
        }
        // Cancel any pending "go offline" timer -- user reconnected in time
        if (entry.offlineTimer) {
          clearTimeout(entry.offlineTimer);
          entry.offlineTimer = null;
        }
        entry.sockets.add(socket.id);

        socket.join('chat-room');

        // Any messages that were only "sent" are now considered delivered
        // to at least one online client.
        messageModel.markAllDelivered();

        io.to('chat-room').emit('presence:update', { onlineUsers: getOnlineUsernames() });
        io.to('chat-room').emit('user:online', { username: currentUsername });

        if (typeof ack === 'function') {
          ack({ success: true, onlineUsers: getOnlineUsernames() });
        }
      } catch (err) {
        console.error('[socket user:join] error:', err);
        if (typeof ack === 'function') ack({ success: false, error: 'Failed to join chat' });
      }
    });

    socket.on('message:send', (payload, ack) => {
      try {
        const { text } = payload || {};
        if (!currentUsername) {
          if (typeof ack === 'function') ack({ success: false, error: 'Not authenticated. Join first.' });
          return;
        }
        if (!text || typeof text !== 'string' || !text.trim()) {
          if (typeof ack === 'function') ack({ success: false, error: 'Message text is required' });
          return;
        }

        const message = messageModel.createMessage({
          username: currentUsername,
          text: text.trim().slice(0, 2000),
        });

        // Broadcast to everyone in the room, including the sender,
        // so all clients render from a single source of truth.
        io.to('chat-room').emit('message:new', message);

        if (typeof ack === 'function') ack({ success: true, data: message });
      } catch (err) {
        console.error('[socket message:send] error:', err);
        if (typeof ack === 'function') ack({ success: false, error: 'Failed to send message' });
      }
    });

    socket.on('message:read', ({ messageId } = {}) => {
      try {
        if (!messageId) return;
        messageModel.updateStatus(messageId, 'read');
        io.to('chat-room').emit('message:status', { id: messageId, status: 'read' });
      } catch (err) {
        console.error('[socket message:read] error:', err);
      }
    });

    socket.on('typing:start', () => {
      if (!currentUsername) return;
      socket.to('chat-room').emit('typing:update', { username: currentUsername, isTyping: true });
    });

    socket.on('typing:stop', () => {
      if (!currentUsername) return;
      socket.to('chat-room').emit('typing:update', { username: currentUsername, isTyping: false });
    });

    socket.on('disconnect', () => {
      try {
        if (!currentUsername) return;
        const entry = presence.get(currentUsername);
        if (!entry) return;

        entry.sockets.delete(socket.id);

        // Only start the "going offline" countdown once ALL of this user's
        // sockets have disconnected (they may have multiple tabs open).
        if (entry.sockets.size === 0) {
          entry.offlineTimer = setTimeout(() => {
            presence.delete(currentUsername);
            io.to('chat-room').emit('presence:update', { onlineUsers: getOnlineUsernames() });
            io.to('chat-room').emit('user:offline', { username: currentUsername });
            io.to('chat-room').emit('typing:update', { username: currentUsername, isTyping: false });
          }, OFFLINE_GRACE_MS);
        }
      } catch (err) {
        console.error('[socket disconnect] error:', err);
      }
    });

    socket.on('error', (err) => {
      console.error('[socket error]', err);
    });
  });
}

module.exports = { attachSocketHandlers };
