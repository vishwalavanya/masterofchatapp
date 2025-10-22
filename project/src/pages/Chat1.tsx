import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Send, LogOut, ChevronDown } from 'lucide-react';
import { useChat } from '../hooks/useChat';
import { useOptimizedTyping } from '../hooks/useOptimizedTyping';
import RobotCloud from '../components/RobotCloud';
import TypingIndicator from '../components/TypingIndicator';
import { onSnapshot, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface Chat1Props {
  nickname: string;
  onLogout: () => void;
}

function Chat1({ nickname, onLogout }: Chat1Props) {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; text: string; by: string } | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const { msgs, send, deleteMessage, loading } = useChat('publicMessages', nickname);
  const { handleTyping, stopTyping } = useOptimizedTyping(nickname);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Handle scroll detection for scroll-to-bottom button
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isAtBottom && msgs.length > 0);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [msgs.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  // Listen for AI typing status - restore real-time listener
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'typing', 'AI'),
      (doc) => {
        if (doc.exists()) {
          const data = doc.data();
          const timestamp = data.timestamp?.toDate();
          const now = new Date();

          // Only show typing if timestamp is recent (within 5 seconds)
          const isRecentTyping = timestamp && 
            (now.getTime() - timestamp.getTime()) < 5000;
          
          setIsTyping(data.isTyping && isRecentTyping);
        } else {
          setIsTyping(false);
        }
      },
      (error) => {
        console.error('Error listening to AI typing:', error);
        setIsTyping(false);
      }
    );

    return unsubscribe;
  }, []);

  // Update AI typing status
  const updateAITypingStatus = async (typing: boolean, delay: number = 0) => {
    try {
      if (delay > 0) {
        setTimeout(async () => {
          await setDoc(doc(db, 'typing', 'AI'), {
            isTyping: typing,
            timestamp: new Date()
          });
        }, delay);
      } else {
        await setDoc(doc(db, 'typing', 'AI'), {
          isTyping: typing,
          timestamp: new Date()
        });
      }
    } catch (error) {
      console.error('Error updating AI typing status:', error);
    }
  };

  // New API-based AI response function
  const getAIResponseFromAPI = async (userMessage: string): Promise<string> => {
    try {
      const response = await fetch('https://gemini-chatbot-backend-hbl7.onrender.com/api/gemini/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      console.log('API Response:', data); // Debug log to see the actual response structure
      
      // Try different possible response field names
      const aiResponse = data.response || data.message || data.text || data.reply || data.answer || data.content;
      
      if (aiResponse && typeof aiResponse === 'string' && aiResponse.trim()) {
        return aiResponse.trim();
      }
      
      // If the entire data is a string response
      if (typeof data === 'string' && data.trim()) {
        return data.trim();
      }
      
      // Log the response structure for debugging
      console.error('Unexpected response structure:', data);
      return "I received your message but couldn't generate a proper response. Please check the console for response details.";
      
    } catch (error) {
      console.error('Error getting AI response:', error);
      
      // Fallback responses for different error scenarios
      if (error instanceof TypeError && error.message.includes('fetch')) {
        return "I'm having trouble connecting to my knowledge base. Please check your internet connection and try again.";
      } else if (error instanceof Error && error.message.includes('HTTP error')) {
        return "My backend service is currently unavailable. Please try again in a few moments.";
      } else {
        return "I encountered an unexpected error while processing your request. Please try asking me something else.";
      }
    }
  };

  const handleReply = (messageId: string, text: string) => {
    const message = msgs.find(msg => msg.id === messageId);
    if (message) {
      setReplyTo({
        id: messageId,
        text: text,
        by: message.by
      });
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    await deleteMessage(messageId);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollButton(false);
  };

  const handleCancelReply = () => {
    setReplyTo(null);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      const userMessage = message.trim();
      
      // Send user message with current nickname
      await send(userMessage, 'text', undefined, undefined, undefined, replyTo);

      // Show AI typing indicator
      updateAITypingStatus(true);

      // Clear input immediately for better UX
      setMessage('');
      setReplyTo(null);
      stopTyping();

      try {
        // Get AI response from your backend API
        const aiResponse = await getAIResponseFromAPI(userMessage);
        
        // Stop typing indicator
        updateAITypingStatus(false);
        
        // Send AI response
        await send(aiResponse, 'text', undefined, undefined, 'AI', replyTo);
        
      } catch (error) {
        console.error('Error in AI response flow:', error);
        
        // Stop typing indicator
        updateAITypingStatus(false);
        
        // Send error message as AI
        await send("I apologize, but I'm experiencing technical difficulties. Please try again later.", 'text', undefined, undefined, 'AI', replyTo);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    if (value.trim()) {
      handleTyping();
    } else {
      stopTyping();
    }
  };

  const formatMessageTime = (timestamp: any) => {
    if (!timestamp) return '';

    // Convert timestamp to Date object
    const messageDate = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);

    // Work with local timezone for accurate "today" detection
    const now = new Date();

    // Get start of today in local timezone
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Check if message was sent today (after midnight)
    const isToday = messageDate >= todayStart;

    if (isToday) {
      // Show only time for today's messages
      return messageDate.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit', 
        hour12: true
      });
    } else {
      // Show date + month + time for previous days
      return messageDate.toLocaleDateString('en-US', { 
        day: 'numeric',
        month: 'short',
        hour: 'numeric', 
        minute: '2-digit', 
        hour12: true
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-sm border-b border-green-200 px-4 py-3 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-green-600" />
            <h1 className="text-xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              AI Teacher 📚
            </h1>
          </div>
          <button onClick={onLogout} className="flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all">
            <LogOut className="w-4 h-4" />
            Exit
          </button>
        </div>
      </div>

      {/* Messages */}
      {/* Book Background Watermark */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-0">
        <div className="text-9xl opacity-15 text-gray-500">📚</div>
      </div>

      <div 
        ref={messagesContainerRef}
        className="max-w-2xl mx-auto p-4 pb-24 relative z-10 h-screen overflow-y-auto"
      >
        {loading && (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📚</div>
            <p className="text-gray-500">Loading messages...</p>
          </div>
        )}
        <div className="space-y-6">
          {msgs.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📚💡</div>
              <p className="text-gray-500 italic">
                Welcome to Doctors Study Portal! Ask me anything about your medical subjects...
              </p>
            </div>
          ) : (
            msgs.map((msg: any) => (
              <RobotCloud
                key={msg.id}
                messageId={msg.id}
                text={msg.text}
                isAI={msg.by === 'AI'}
                isOwn={msg.by === nickname && msg.by !== 'AI'}
                type={msg.type}
                currentUserNickname={nickname}
                onReply={handleReply}
                onDelete={handleDeleteMessage}
                replyTo={msg.replyTo}
                timestamp={formatMessageTime(msg.ts)}
              />
            ))
          )}
          {isTyping && (
            <TypingIndicator nickname="AI" />
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="fixed bottom-32 right-6 bg-green-500 text-white p-3 rounded-full shadow-lg hover:bg-green-600 transition-all z-40"
          title="Scroll to latest message"
        >
          💉
        </button>
      )}
      
      {/* Message Input */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-green-200 p-4 z-50 shadow-lg">
        {/* Reply preview */}
        {replyTo && (
          <div className="max-w-2xl mx-auto mb-3">
            <div className="bg-blue-50 border-l-4 border-blue-400 p-3 rounded-r-lg flex items-center justify-between">
              <div>
                <div className="text-xs text-blue-600 font-medium">Replying to AI</div>
                <div className="text-sm text-gray-700 truncate">{replyTo.text}</div>
              </div>
              <button
                onClick={handleCancelReply}
                className="text-gray-400 hover:text-gray-600 ml-2"
              >
                ✕
              </button>
            </div>
          </div>
        )}
        
        <form onSubmit={handleSendMessage} className="max-w-2xl mx-auto">
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <textarea
                value={message}
                onChange={handleInputChange}
                placeholder="Ask me anything..."
                className="w-full px-4 py-3 rounded-2xl border border-green-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none resize-none transition-all bg-white shadow-sm"
                rows={1}
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  } else if (e.key === 'Escape') {
                    stopTyping();
                  }
                }}
              />
            </div>
            <button
              type="submit"
              disabled={!message.trim()}
              className="bg-gradient-to-r from-green-500 to-emerald-500 text-white p-3 rounded-2xl hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl z-10"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
      </div>

      {/* Floating Study Icons */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-5 text-green-200 text-2xl animate-bounce">🩺</div>
        <div className="absolute top-40 right-8 text-emerald-200 text-xl animate-pulse">👨‍⚕️</div>
        <div className="absolute bottom-32 left-12 text-teal-300 text-3xl animate-bounce">🩺</div>
        <div className="absolute top-60 right-20 text-green-300 text-2xl animate-pulse">👩‍⚕️</div>
        <div className="absolute bottom-60 left-20 text-emerald-300 text-xl animate-bounce">🩺</div>
        <div className="absolute top-80 left-40 text-blue-300 text-2xl animate-pulse">👨‍⚕️</div>
      </div>
    </div>
  );
}

export default Chat1;