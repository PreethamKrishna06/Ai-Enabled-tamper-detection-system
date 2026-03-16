import React, { useState } from 'react';
import { useApi } from '../hooks/useApi';
import { Card } from '../components/Card';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MessageSquare, Send } from 'lucide-react';

function Assistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const { post, loading } = useApi();

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');

    const result = await post('/api/chat', { message: input });

    if (result.success) {
      const aiMessage = { role: 'assistant', content: result.data.response, timestamp: Date.now() };
      setMessages(prev => [...prev, aiMessage]);
    } else {
      const errorMessage = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', timestamp: Date.now() };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
          <MessageSquare className="text-primary" />
          AI ASSISTANT
        </h1>
        <p className="text-gray-500 text-sm mt-1 font-mono">
          // INTELLIGENT SYSTEM GUIDANCE
        </p>
      </div>

      <Card className="h-[600px] flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              <MessageSquare size={48} className="mx-auto mb-4 opacity-50" />
              <p>Ask me anything about the TamperGuard system!</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-primary text-white'
                      : 'bg-dark-700 text-gray-100'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  <p className="text-xs opacity-50 mt-2">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-dark-700 p-4 rounded-lg">
                <LoadingSpinner size="sm" />
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Ask a question..."
            className="flex-1 bg-dark-700 border border-dark-600 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-primary"
            disabled={loading}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="btn-primary flex items-center gap-2"
          >
            <Send size={18} />
            Send
          </button>
        </div>
      </Card>
    </div>
  );
}

export default Assistant;
