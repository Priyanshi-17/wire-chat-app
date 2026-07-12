import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';

export default function MessageList({ messages, username, isLoading, error }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  if (isLoading) {
    return (
      <div className="message-list message-list-center">
        <p className="muted">Loading previous messages…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="message-list message-list-center">
        <p className="error-text">Couldn't load chat history: {error}</p>
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="message-list message-list-center">
        <p className="muted">No messages yet. Say hello to start the conversation.</p>
      </div>
    );
  }

  return (
    <div className="message-list">
      {messages.map((message, i) => {
        const prev = messages[i - 1];
        const showAuthor = !prev || prev.username !== message.username;
        return (
          <MessageBubble
            key={message.id}
            message={message}
            isOwn={message.username === username}
            showAuthor={showAuthor}
          />
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
