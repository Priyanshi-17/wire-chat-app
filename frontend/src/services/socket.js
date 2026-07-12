import { io } from 'socket.io-client';
import { API_URL } from './api';

/**
 * A single shared socket instance for the whole app. Created lazily and
 * lazily-connected (autoConnect: false) so we only open the connection
 * once the user has actually "logged in" with a username.
 */
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(API_URL, {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
  }
  return socket;
}
