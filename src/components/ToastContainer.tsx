import { useState } from 'react';

export default function ToastContainer() {
  const [messages, setMessages] = useState([]);
  const [autoCloseTimer, setAutoCloseTimer] = useState<number | null>(null);

  const addMessage = (message: string, type: 'success' | 'error' | 'info' = 'info', duration: number = 5000) => {
    const id = Date.now();
    setMessages(prev => [...prev, { id, message, type }]);
    if (type !== 'info') {
      const timeout = setTimeout(() => {
        setMessages(prev => prev.filter(m => m.id !== id));
        setAutoCloseTimer(null);
      }, duration);
      setAutoCloseTimer(timeout);
    }
  };

  return (
    <div className="fixed bottom-0 right-0 p-4 z-50">
      {messages.map(msg => (
        <div
          key={msg.id}
          className={`p-4 rounded-md shadow-md transition-all duration-300 ${
            msg.type === 'success' ? 'bg-green-600 text-white' :
            msg.type === 'error' ? 'bg-red-600 text-white' :
            'bg-blue-600 text-white'
          }`}
          {msg.type === 'info' && (
            <button
              onClick={() => setMessages(prev => prev.filter(m => m.id !== msg.id))}
              className="ml-2 text-sm text-gray-600 hover:text-gray-500"
            >
              ×
            </button>
          )}
        </div>
      </div>
    </div>
  );
}