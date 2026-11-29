import { useState, useEffect, useCallback } from 'react';
import { registerToast } from './toast-comp.js';
import Toast from './toast.tsx';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Message {
  id: number;
  message: string;
  type: ToastType;
}

export default function ToastContainer() {
  const [messages, setMessages] = useState<Message[]>([]);

  const addMessage = useCallback(
    (message: string, type: string = 'info', duration: number = 5000) => {
      const id = Date.now();
      let validType: ToastType = 'info';
      if (type === 'success' || type === 'error' || type === 'info' || type === 'warning') {
        validType = type;
      }
      setMessages((prev) => [...prev, { id, message, type: validType }]);
      if (type !== 'info') {
        setTimeout(() => {
          setMessages((prev) => prev.filter((m) => m.id !== id));
        }, duration);
      }
    },
    []
  );

  useEffect(() => {
    registerToast(addMessage);
  }, [addMessage]);

  return (
    <div className="fixed bottom-0 right-0 p-4 z-50 flex flex-col gap-2">
      {messages.map((msg) => (
        <Toast
          key={msg.id}
          id={msg.id}
          message={msg.message}
          type={msg.type}
          onClose={() => setMessages((prev) => prev.filter((m) => m.id !== msg.id))}
        />
      ))}
    </div>
  );
}
