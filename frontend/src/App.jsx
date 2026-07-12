import { useEffect, useState } from 'react';
import Login, { STORAGE_KEY } from './components/Login';
import ChatHeader from './components/ChatHeader';
import MessageList from './components/MessageList';
import MessageInput from './components/MessageInput';
import TypingIndicator from './components/TypingIndicator';
import { useChat } from './hooks/useChat';

export default function App() {
  const [username, setUsername] = useState(() => localStorage.getItem(STORAGE_KEY) || '');

  const {
    messages,
    onlineUsers,
    typingUsers,
    connectionStatus,
    isLoadingHistory,
    historyError,
    sendMessage,
    startTyping,
    stopTyping,
  } = useChat(username);

  // Keep the tab title reflecting connection state — a small but useful signal
  useEffect(() => {
    document.title = connectionStatus === 'online' ? 'Wire — Chat' : 'Wire — reconnecting…';
  }, [connectionStatus]);

  if (!username) {
    return <Login onLogin={setUsername} />;
  }

  return (
    <div className="app-shell">
      <ChatHeader
        username={username}
        connectionStatus={connectionStatus}
        onlineUsers={onlineUsers}
        onLogout={() => {
          localStorage.removeItem(STORAGE_KEY);
          setUsername('');
        }}
      />
      <MessageList messages={messages} username={username} isLoading={isLoadingHistory} error={historyError} />
      <TypingIndicator typingUsers={typingUsers} />
      <MessageInput
        onSend={sendMessage}
        onTyping={startTyping}
        onStopTyping={stopTyping}
        disabled={connectionStatus === 'offline'}
      />
    </div>
  );
}
