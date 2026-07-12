import { useState } from 'react';

const STORAGE_KEY = 'wire.username';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = username.trim();
    if (trimmed.length < 2) {
      setError('Use at least 2 characters.');
      return;
    }
    if (trimmed.length > 24) {
      setError('Keep it under 24 characters.');
      return;
    }
    localStorage.setItem(STORAGE_KEY, trimmed);
    onLogin(trimmed);
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="40" height="40">
            <rect x="4" y="10" width="40" height="28" rx="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M6 13 L24 27 L42 13" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1>Wire</h1>
        <p className="login-sub">Pick a name to enter the room. No password, no signup — just you and whoever else is online.</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="username" className="sr-only">Username</label>
          <input
            id="username"
            autoFocus
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. jordan"
            maxLength={24}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'username-error' : undefined}
          />
          {error && <p id="username-error" className="field-error">{error}</p>}
          <button type="submit">Enter room →</button>
        </form>
      </div>
    </div>
  );
}

export { STORAGE_KEY };
