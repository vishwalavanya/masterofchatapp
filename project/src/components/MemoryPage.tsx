import React, { useEffect } from 'react';
import { Heart, LogOut, BookOpen, Camera, ChevronDown } from 'lucide-react';
import { useMemory } from '../hooks/useMemory';
import { useLastSeen } from '../hooks/useLastSeen';
import RobotCloudMemory from './RobotCloudMemory';
import PresenceIndicator from './PresenceIndicator';
import PresenceDebugPanel from './PresenceDebugPanel';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { useCameraState } from '../hooks/useCameraState';
import CameraButton from '../components/CameraButton';

interface MemoryPageProps {
  nickname: 'Vishwa' | 'Ammu';
  onClose: () => void;
  onNavigateToChat1: () => void;
  onNavigateToChat2: () => void;
  onNavigateToChat3: () => void;
}

function MemoryPage({ 
  nickname, 
  onClose, 
  onNavigateToChat1, 
  onNavigateToChat2, 
  onNavigateToChat3 
}: MemoryPageProps) {
  const { memoryMessages, loading } = useMemory(nickname);
  const [showScrollButton, setShowScrollButton] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const messagesContainerRef = React.useRef<HTMLDivElement>(null);

  // Camera face detection
  const { isCameraOn, toggleCamera, setCameraOff, isLoading: isCameraStateLoading } = useCameraState(nickname);
  
  const handleFaceViolation = () => {
    console.log('🚨 Face violation detected, redirecting to Chat1...');
    setCameraOff(); // Turn off camera
    onNavigateToChat1(); // Redirect to Chat1
  };

  const { isLoading: isCameraLoading, faceCount } = useFaceDetection({
    isEnabled: isCameraOn,
    onViolation: handleFaceViolation,
    onToggle: setCameraOff
  });

  // Reset camera when exiting MemoryPage
  useEffect(() => {
    return () => {
      if (isCameraOn) {
        console.log('🚪 Exiting MemoryPage, turning off camera...');
        setCameraOff();
      }
    };
  }, [isCameraOn, setCameraOff]);

  // Last seen tracking
  const otherUser = nickname === 'Vishwa' ? 'Ammu' : 'Vishwa';
  const { otherUserLastSeen, isOtherUserOnline, connectionStatus } = useLastSeen({
    userId: nickname,
    otherUserId: otherUser
  });

  // Auto-scroll to latest message when messages load
  useEffect(() => {
    if (memoryMessages.length > 0 && !loading) {
      const timeout = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [memoryMessages.length, loading]);

  // Handle scroll detection for scroll-to-bottom button
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isAtBottom && memoryMessages.length > 0);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [memoryMessages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollButton(false);
  };
  const formatMessageTime = (timestamp: any) => {
    if (!timestamp) return '';

    // Convert timestamp to Date object
    const messageDate = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);

    // Convert to IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    const messageIST = new Date(messageDate.getTime() + istOffset);
    const nowIST = new Date(new Date().getTime() + istOffset);

    // Get start of today in IST
    const todayStartIST = new Date(nowIST);
    todayStartIST.setHours(0, 0, 0, 0);

    // Check if message was sent today (IST)
    const isToday = messageIST >= todayStartIST;

    if (isToday) {
      // Show only time for today's messages
      return messageIST.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC'
      });
    } else {
      // Show date + month + time for previous days
      return messageIST.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC'
      });
    }
  };

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: 'url(https://i.postimg.cc/tT43g7W9/Whats-App-Image-2025-08-14-at-22-04-13-2b4f9f06.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Background overlay for better readability */}
      <div className="absolute inset-0 bg-black/10"></div>
      
      {/* Face Detection Video Display */}
      {isCameraOn && (
        <CameraButton 
          isCameraOn={isCameraOn}
          toggleCamera={toggleCamera}
          isLoading={isCameraLoading}
          faceCount={faceCount}
        />
      )}

      {/* Fixed Header with Chat3 colors */}
      <div className="fixed top-0 left-0 right-0 bg-transparent backdrop-blur-md px-4 py-4 z-50 shadow-lg border-b border-white/30 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)]">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            {/* Left side - Logo and title */}
            <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
              <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-white flex-shrink-0" />
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-bold text-white truncate">
                  {nickname}'s Memories ✨
                </h1>
                <PresenceIndicator
                  isOnline={isOtherUserOnline}
                  lastSeen={otherUserLastSeen}
                  connectionStatus={connectionStatus}
                  className="text-xs text-white"
                />
              </div>
            </div>
            
            {/* Right side - Navigation buttons */}
            <div className="flex items-center gap-2 sm:gap-2 flex-shrink-0">
              <button
                onClick={onNavigateToChat1}
                className="px-3 py-2 sm:px-3 sm:py-2 rounded-full text-sm sm:text-xs font-semibold bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                title="Go to Chat1"
              >
                1
              </button>
              
              <button
                onClick={onNavigateToChat2}
                className="px-3 py-2 sm:px-3 sm:py-2 rounded-full text-sm sm:text-xs font-semibold bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                title="Go to Chat2"
              >
                2
              </button>
              
              <button
                onClick={onNavigateToChat3}
                className="px-3 py-2 sm:px-3 sm:py-2 rounded-full text-sm sm:text-xs font-semibold bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors"
                title="Go to Chat3"
              >
                3
              </button>

              {/* Desktop/Laptop exit button */}
              <button
                onClick={onClose}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-gray-200 text-gray-700 hover:bg-gray-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Exit</span>
              </button>

              {/* Mobile exit button */}
              <button
                onClick={onClose}
                className="sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-full bg-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-200 transition-colors"
                title="Exit"
              >
                <LogOut className="w-5 h-5" />
                <span>Exit</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div 
        ref={messagesContainerRef}
        className="pt-20 sm:pt-20 pb-8 max-w-4xl mx-auto p-4 relative z-10 min-h-screen overflow-y-auto"
      >
        {loading && (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">✨</div>
            <p className="text-white">Loading memories...</p>
          </div>
        )}
        
        <div className="space-y-2">
          {memoryMessages.length === 0 && !loading ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">✨💭</div>
              <p className="text-white italic">No memories saved yet...</p>
              <p className="text-white/70 text-sm mt-2">Star messages in Chat2 or Chat3 to save them here</p>
            </div>
          ) : (
            memoryMessages.map((msg) => (
              <RobotCloudMemory
                key={msg.id}
                messageId={msg.originalMessageId}
                text={msg.text}
                imageUrl={msg.imageUrl}
                fileName={msg.fileName}
                isOwn={msg.originalSender === nickname}
                isUser={msg.originalSender === nickname}
                isAI={false}
                type={msg.type}
                currentUserNickname={nickname}
                timestamp={formatMessageTime(msg.originalTimestamp)}
                useBlackText={false}
                replyTo={msg.replyTo}
                msg={msg}
                originalSender={msg.originalSender}
                onRemoveFromMemory={() => {
                  // Message will be automatically removed from UI via real-time listener
                }}
              />
            ))
          )}
          <div ref={messagesEndRef} />
          {/* Extra spacing */}
          <div className="h-8"></div>
        </div>
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="fixed bottom-32 right-6 mb-4 bg-[#4A6FA5] text-white p-3 rounded-full shadow-lg hover:bg-[#3A5F95] transition-all z-40"
          title="Scroll to latest memory"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
      )}
      {/* Camera button - Always visible, positioned like scroll button */}
      <button
        onClick={toggleCamera}
        className={`fixed bottom-20 right-6 p-3 mb-2 rounded-full shadow-lg transition-all z-40 ${
          isCameraOn 
            ? 'bg-red-500 text-white hover:bg-red-600' 
            : 'bg-white text-gray-600 hover:bg-gray-100'
        }`}
        title={isCameraOn ? "Turn off camera" : "Turn on camera"}
      >
        <Camera className="w-6 h-6" />
      </button>

      {/* Floating Love Emojis */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden transition-opacity duration-500">
        <div className="absolute top-20 left-10 text-pink-300 text-3xl animate-bounce">✨</div>
        <div className="absolute top-32 right-20 text-yellow-300 text-2xl animate-pulse">💫</div>
        <div className="absolute bottom-40 left-32 text-purple-300 text-4xl animate-bounce">⭐</div>
        <div className="absolute bottom-20 right-16 text-blue-300 text-2xl animate-pulse">🌟</div>
        <div className="absolute top-60 right-32 text-pink-300 text-2xl animate-pulse">✨</div>
      </div>

      {/* Presence Debug Panel (only in development) */}
      {process.env.NODE_ENV === 'development' && (
        <PresenceDebugPanel
          userId={nickname}
          isOtherUserOnline={isOtherUserOnline}
          otherUserLastSeen={otherUserLastSeen}
          connectionStatus={connectionStatus}
        />
      )}
    </div>
  );
}

export default MemoryPage;