const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Thin wrapper around fetch so components never deal with raw responses,
 * URL building, or JSON error shapes directly.
 */
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch (networkErr) {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    // non-JSON response (e.g. 502 from a proxy) - fall through with body = null
  }

  if (!response.ok || !body?.success) {
    throw new Error(body?.error || `Request failed (${response.status})`);
  }

  return body.data;
}

export const chatApi = {
  /** GET /api/messages — fetch chat history, used on load/refresh */
  fetchHistory: () => request('/api/messages'),

  /** POST /api/messages — send a message over REST (fallback if sockets are unavailable) */
  sendMessage: (username, text) =>
    request('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ username, text }),
    }),
};

export { API_URL };
