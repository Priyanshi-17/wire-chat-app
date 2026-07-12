export default function ChatHeader({ username, connectionStatus, onlineUsers, onLogout }) {
  const statusLabel = {
    online: 'Live',
    connecting: 'Connecting…',
    offline: 'Reconnecting…',
  }[connectionStatus];

  const otherOnlineCount = onlineUsers.filter((u) => u !== username).length;

  return (
    <header className="chat-header">
      <div className="chat-header-left">
        <span className={`status-dot status-${connectionStatus}`} aria-hidden="true" />
        <div>
          <h2>General room</h2>
          <p className="chat-header-sub">
            {statusLabel} · {otherOnlineCount} other{otherOnlineCount === 1 ? '' : 's'} online
          </p>
        </div>
      </div>
      <div className="chat-header-right">
        <span className="me-badge">{username}</span>
        <button className="logout-btn" onClick={onLogout} title="Switch user">
          Switch
        </button>
      </div>
    </header>
  );
}
