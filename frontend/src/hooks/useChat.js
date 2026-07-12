import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../services/socket';
import { chatApi } from '../services/api';

const TYPING_STOP_DELAY = 1500;

export function useChat(username) {
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // connecting | online | offline
  const [historyError, setHistoryError] = useState(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  // Load chat history once on mount (also covers "view previous messages after refresh")
  useEffect(() => {
    let cancelled = false;
    setIsLoadingHistory(true);
    chatApi
      .fetchHistory()
      .then((history) => {
        if (!cancelled) {
          setMessages(history);
          setHistoryError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setHistoryError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Wire up the socket once we have a username
  useEffect(() => {
    if (!username) return undefined;

    const socket = getSocket();
    socket.connect();
    setConnectionStatus('connecting');

    function handleConnect() {
      setConnectionStatus('online');
      socket.emit('user:join', username, (res) => {
        if (res?.success) {
          setOnlineUsers(res.onlineUsers || []);
        }
      });
    }

    function handleDisconnect() {
      setConnectionStatus('offline');
    }

    function handleNewMessage(message) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev; // avoid dupes
        return [...prev, message];
      });
    }

    function handleStatusUpdate({ id, status }) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    }

    function handlePresenceUpdate({ onlineUsers: users }) {
      setOnlineUsers(users || []);
    }

    function handleTypingUpdate({ username: typer, isTyping }) {
      setTypingUsers((prev) => {
        const withoutTyper = prev.filter((u) => u !== typer);
        return isTyping ? [...withoutTyper, typer] : withoutTyper;
      });
    }

    function handleConnectError() {
      setConnectionStatus('offline');
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('message:new', handleNewMessage);
    socket.on('message:status', handleStatusUpdate);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('typing:update', handleTypingUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('message:new', handleNewMessage);
      socket.off('message:status', handleStatusUpdate);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('typing:update', handleTypingUpdate);
      socket.disconnect();
    };
  }, [username]);

  const sendMessage = useCallback(
    (text) => {
      const trimmed = text.trim();
      if (!trimmed) return Promise.resolve();

      const socket = getSocket();
      stopTyping();

      if (socket.connected) {
        return new Promise((resolve) => {
          socket.emit('message:send', { text: trimmed }, (res) => {
            if (!res?.success) {
              setHistoryError(res?.error || 'Failed to send message');
            }
            resolve(res);
          });
        });
      }

      // Fallback to REST if the socket is momentarily disconnected,
      // so the user isn't blocked from sending while reconnecting.
      return chatApi
        .sendMessage(username, trimmed)
        .then((message) => {
          setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        })
        .catch((err) => setHistoryError(err.message));
    },
    [username]
  );

  const startTyping = useCallback(() => {
    const socket = getSocket();
    if (!socket.connected) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing:start');
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, TYPING_STOP_DELAY);
  }, []);

  function stopTyping() {
    const socket = getSocket();
    clearTimeout(typingTimeoutRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      if (socket.connected) socket.emit('typing:stop');
    }
  }

  const markAsRead = useCallback((messageId) => {
    const socket = getSocket();
    if (socket.connected) socket.emit('message:read', { messageId });
  }, []);

  return {
    messages,
    onlineUsers,
    typingUsers: typingUsers.filter((u) => u !== username),
    connectionStatus,
    isLoadingHistory,
    historyError,
    sendMessage,
    startTyping,
    stopTyping,
    markAsRead,
  };
}
