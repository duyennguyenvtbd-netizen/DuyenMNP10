

import React, { useState, useEffect, useRef } from 'react';
import type { ActivityType, ChatMessage, ProgressEntry } from '../types';
// Fix: Use import instead of require.
import { geminiService } from '../services/geminiService';

interface ConversationProps {
  onActivity: (entry: ProgressEntry) => void;
  speak: (text: string) => void;
}

const Conversation: React.FC<ConversationProps> = ({ onActivity, speak }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  // Fix: Change type to any to avoid missing SpeechRecognition type definitions
  const recognitionRef = useRef<any | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    geminiService.initializeChat();
    setMessages([{ sender: 'bot', text: 'Chào bé, bé nói chuyện với Bé Bot nhé!' }]);
  }, [geminiService]);

  useEffect(() => {
    chatContainerRef.current?.scrollTo(0, chatContainerRef.current.scrollHeight);
  }, [messages]);

  useEffect(() => {
    // Fix: Cast window to any to access non-standard SpeechRecognition properties
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'vi-VN';
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
            setPermissionError("Bé Bot không được phép dùng micro. Con hãy nhờ ba mẹ bật micro trong cài đặt của trình duyệt nhé.");
        } else if (event.error === 'no-speech') {
            // Silently ignore no-speech as user might just be thinking.
        } else {
            setPermissionError("Có lỗi xảy ra với micro. Con thử lại sau nhé.");
        }
      };

      // Fix: Add type to event parameter
      recognition.onresult = async (event: any) => {
        const userText = event.results[0][0].transcript;
        setMessages(prev => [...prev, { sender: 'user', text: userText }]);
        setIsBotTyping(true);
        
        onActivity({
            type: 'Hội thoại' as ActivityType,
            value: 'user message',
            timestamp: new Date()
        });

        const botResponse = await geminiService.sendChatMessage(userText);
        setMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
        setIsBotTyping(false);
        speak(botResponse);
      };
      recognitionRef.current = recognition;
    }
  }, [onActivity, speak, geminiService]);

  const handleListen = () => {
    setPermissionError(null);
    if (recognitionRef.current && !isListening) {
      recognitionRef.current.start();
    }
  };

  return (
    <div className="p-4 bg-white rounded-2xl shadow-lg flex flex-col h-[70vh]">
      <h2 className="text-2xl font-bold text-orange-600 mb-4 text-center">Nói cùng Bé Bot</h2>
      <div ref={chatContainerRef} className="flex-grow p-4 bg-orange-50 rounded-lg overflow-y-auto mb-4 space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.sender === 'bot' && <div className="w-10 h-10 rounded-full bg-orange-400 flex items-center justify-center text-2xl">🤖</div>}
            <div className={`max-w-[70%] p-3 rounded-2xl ${msg.sender === 'user' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isBotTyping && (
             <div className="flex items-end gap-2 justify-start">
                 <div className="w-10 h-10 rounded-full bg-orange-400 flex items-center justify-center text-2xl">🤖</div>
                 <div className="p-3 rounded-2xl bg-gray-200 text-gray-800 rounded-bl-none">
                     <div className="flex items-center space-x-1">
                         <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                         <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                         <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                     </div>
                 </div>
             </div>
        )}
      </div>
      {permissionError && (
          <p className="text-center text-red-600 mb-2 font-semibold">{permissionError}</p>
      )}
      <button
        onClick={handleListen}
        disabled={isListening || isBotTyping}
        className={`w-full py-4 text-white font-bold text-lg rounded-lg shadow-md flex items-center justify-center gap-2 transition-colors ${
          isListening ? 'bg-red-500' : 'bg-orange-500 hover:bg-orange-600'
        } disabled:bg-gray-400`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
          <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4z" />
          <path d="M3 8a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" /><path d="M7 12a4 4 0 00-4 4v1a1 1 0 001 1h10a1 1 0 001-1v-1a4 4 0 00-4-4H7z" />
        </svg>
        {isListening ? 'Đang nghe...' : 'Nhấn để nói'}
      </button>
    </div>
  );
};

export default Conversation;