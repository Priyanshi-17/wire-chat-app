const express = require('express');
const { getMessages, createMessage } = require('../controllers/messageController');

const router = express.Router();

// GET  /api/messages  -> fetch chat history
router.get('/', getMessages);

// POST /api/messages  -> send a message (also broadcast over socket.io)
router.post('/', createMessage);

module.exports = router;
