import { useState } from 'react';

export default function MessageInput({ onSend, onTyping, onStopTyping, disabled }) {
  const [text, setText] = useState('');

  function handleChange(e) {
    setText(e.target.value);
    if (e.target.value.trim()) {
      onTyping();
    } else {
      onStopTyping();
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
    onStopTyping();
  }

  return (
    <form className="message-input-bar" onSubmit={handleSubmit}>
      <input
        value={text}
        onChange={handleChange}
        onBlur={onStopTyping}
        placeholder={disabled ? 'Reconnecting…' : 'Write a message'}
        aria-label="Message"
        autoComplete="off"
      />
      <button type="submit" disabled={!text.trim()} aria-label="Send message">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M3 11.5L20.5 3L12.5 20.5L10.5 13L3 11.5Z" fill="currentColor" />
        </svg>
      </button>
    </form>
  );
}
