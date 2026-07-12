function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

const STATUS_LABEL = {
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
};

export default function MessageBubble({ message, isOwn, showAuthor }) {
  return (
    <div className={`message-row ${isOwn ? 'own' : ''}`}>
      <div className="message-bubble">
        {showAuthor && !isOwn && <span className="message-author">{message.username}</span>}
        <p className="message-text">{message.text}</p>
        <div className="message-meta">
          <span className="postmark">{formatTime(message.createdAt)}</span>
          {isOwn && <span className={`message-status status-${message.status}`}>{STATUS_LABEL[message.status] || ''}</span>}
        </div>
      </div>
    </div>
  );
}
