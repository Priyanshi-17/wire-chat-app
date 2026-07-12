const messageModel = require('../models/messageModel');

const MAX_MESSAGE_LENGTH = 2000;

/**
 * GET /api/messages
 * Fetch chat history (used by the frontend on load/refresh).
 */
function getMessages(req, res) {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 200, 500);
    const messages = messageModel.getHistory(limit);
    return res.status(200).json({ success: true, data: messages });
  } catch (err) {
    console.error('[getMessages] error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch chat history' });
  }
}

/**
 * POST /api/messages
 * Persist a message via REST. The actual real-time fan-out to other
 * clients is done by the Socket.io handler that calls this same model,
 * but this REST endpoint exists so message creation also works over
 * plain HTTP (per spec) and so non-socket clients / tests can post messages.
 */
function createMessage(req, res) {
  try {
    const { username, text } = req.body || {};

    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ success: false, error: 'username is required' });
    }
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ success: false, error: 'text is required' });
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ success: false, error: `text exceeds ${MAX_MESSAGE_LENGTH} characters` });
    }

    const message = messageModel.createMessage({
      username: username.trim().slice(0, 40),
      text: text.trim(),
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('message:new', message);
    }

    return res.status(201).json({ success: true, data: message });
  } catch (err) {
    console.error('[createMessage] error:', err);
    return res.status(500).json({ success: false, error: 'Failed to send message' });
  }
}

module.exports = {
  getMessages,
  createMessage,
};
