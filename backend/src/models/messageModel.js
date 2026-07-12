const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

/**
 * Data access layer for chat messages.
 * Keeping all raw SQL in one place makes the rest of the app storage-agnostic;
 * swapping SQLite for MongoDB/Postgres later only means rewriting this file.
 */

const insertStmt = db.prepare(`
  INSERT INTO messages (id, username, text, status, created_at)
  VALUES (@id, @username, @text, @status, @created_at)
`);

const listStmt = db.prepare(`
  SELECT id, username, text, status, created_at as createdAt
  FROM messages
  ORDER BY created_at ASC
  LIMIT ?
`);

const updateStatusStmt = db.prepare(`
  UPDATE messages SET status = ? WHERE id = ?
`);

const markAllDeliveredStmt = db.prepare(`
  UPDATE messages SET status = 'delivered' WHERE status = 'sent'
`);

function createMessage({ username, text }) {
  const message = {
    id: uuidv4(),
    username,
    text,
    status: 'sent',
    created_at: new Date().toISOString(),
  };
  insertStmt.run(message);
  return {
    id: message.id,
    username: message.username,
    text: message.text,
    status: message.status,
    createdAt: message.created_at,
  };
}

function getHistory(limit = 200) {
  return listStmt.all(limit);
}

function updateStatus(id, status) {
  updateStatusStmt.run(status, id);
}

function markAllDelivered() {
  markAllDeliveredStmt.run();
}

module.exports = {
  createMessage,
  getHistory,
  updateStatus,
  markAllDelivered,
};
