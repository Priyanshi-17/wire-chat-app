export default function TypingIndicator({ typingUsers }) {
  if (!typingUsers.length) return <div className="typing-slot" aria-hidden="true" />;

  const label =
    typingUsers.length === 1
      ? `${typingUsers[0]} is typing`
      : typingUsers.length === 2
      ? `${typingUsers[0]} and ${typingUsers[1]} are typing`
      : `${typingUsers.length} people are typing`;

  return (
    <div className="typing-slot" role="status" aria-live="polite">
      <span className="typing-dots">
        <span />
        <span />
        <span />
      </span>
      {label}
    </div>
  );
}
