import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Send, LogOut, Plus, X, Sparkles, Camera, Smile } from 'lucide-react';
import InstagramPlusButton from '../components/InstagramPlusButton';
import MoodPicker from '../components/MoodPicker';
import MoodDisplay from '../components/MoodDisplay';
import ReplyToMoodPill from '../components/ReplyToMoodPill';
import { useChat } from '../hooks/useChat';
import { useMood } from '../hooks/useMood';
import { useOptimizedTyping } from '../hooks/useOptimizedTyping';
import { useOptimizedActivity, useOtherUserActivity } from '../hooks/useOptimizedActivity';
import KissEmojiRain from '../components/KissEmojiRain';
import RobotCloudChat3 from '../components/RobotCloudChat3';
import MoodReactor from '../components/MoodReactor';
import { useMessageSeen } from '../hooks/useMessageSeen';
import { useTabVisibility } from '../hooks/useTabVisibility';
import TypingIndicatorChat3 from '../components/TypingIndicatorChat3';
import { uploadImageToSupabase, uploadVideoToSupabase, uploadFileToSupabase } from '../lib/supabase';
import { onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { lastSeenDb } from '../firebase-lastseen';
import { useMoodReactor } from '../hooks/useMoodReactor';
import { useHugDetection } from '../hooks/useHugDetection';
import { useLastSeen } from '../hooks/useLastSeen';
import PresenceIndicator from '../components/PresenceIndicator';
import PresenceDebugPanel from '../components/PresenceDebugPanel';
import { Heart } from "lucide-react";

import { useFaceDetection } from '../hooks/useFaceDetection';
import { useCameraState } from '../hooks/useCameraState';
import CameraButton from '../components/CameraButton';
import EmojiPicker from '../components/EmojiPicker';
import EmojiMiniBar from '../components/EmojiMiniBar';
import { useFrequentEmojis } from '../hooks/useFrequentEmojis';
import VideoPreviewModal from '../components/VideoPreviewModal';
import FilePreviewModal from '../components/FilePreviewModal';

// Voice message imports
import { VoiceRecordButton } from '../components/VoiceRecordButton';
import { VoiceMessagePreview } from '../components/VoiceMessagePreview';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import VoiceMessageInline from '../components/VoiceMessageInline';

const BACKEND_URL = "https://whatsapp-very-final-notification.onrender.com";

interface Chat3Props {
  nickname: 'Vishwa' | 'Ammu';
  onLogout: () => void;
  onSwitchToAIChat: () => void;
  onSwitchToChat2: () => void;
  onOpenMemory?: () => void;
}

function Chat3({ nickname, onLogout, onSwitchToAIChat, onSwitchToChat2, onOpenMemory }: Chat3Props) {
  const [message, setMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showKissRain, setShowKissRain] = useState(false);

  // Partner's typing state (from Firestore)
  const [isTyping, setIsTyping] = useState(false);
  const [currentChat, setCurrentChat] = useState('chat3');

  // Local typing state (MY typing) - used for MoodReactor gate
  const [selfTyping, setSelfTyping] = useState(false);

  const [useBlackText, setUseBlackText] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; text: string; by: string } | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [selectedMessageForDelete, setSelectedMessageForDelete] = useState<string | null>(null);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [replyToMood, setReplyToMood] = useState<{ emoji: string; partnerNickname: string } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Voice recorder state
  const {
    isRecording,
    recordingTime,
    audioBlob,
    audioUrl,
    startRecording,
    stopRecording,
    cancelRecording,
    resetRecording,
  } = useVoiceRecorder();

  // Camera face detection
  const { isCameraOn, toggleCamera, setCameraOff, isLoading: isCameraStateLoading } = useCameraState(nickname);
  
  const handleFaceViolation = () => {
    console.log('🚨 Face violation detected, redirecting to Chat1...');
    setCameraOff(); // Turn off camera
    onSwitchToAIChat(); // Redirect to Chat1
  };

  const { isLoading: isCameraLoading, faceCount } = useFaceDetection({
    isEnabled: isCameraOn,
    onViolation: handleFaceViolation,
    onToggle: setCameraOff
  });

  const { msgs, send, clear, deleteMessage, loading } = useChat('privateMessages', nickname);
  const { userMood, otherUserMood, setMood, deleteMood } = useMood(nickname);
  const { handleTyping, stopTyping } = useOptimizedTyping(nickname);
  useOptimizedActivity(nickname);
  const otherUserActive = useOtherUserActivity(nickname === 'Vishwa' ? 'Ammu' : 'Vishwa');

  // Set current chat context for cross-chat typing detection
  useEffect(() => {
    const setChatContext = async () => {
      try {
        await setDoc(doc(lastSeenDb, 'userContext', nickname), {
          currentChat: 'chat3',
          timestamp: serverTimestamp(),
          userId: nickname
        });
      } catch (error) {
        console.error('Error setting chat context:', error);
      }
    };
    setChatContext();
  }, [nickname]);

  // Tab visibility and message seen tracking
  const isTabActive = useTabVisibility();
  const { socket } = useMessageSeen({
    nickname,
    messages: msgs,
    isTabActive
  });

  // Frequent emojis tracking
  const { updateFrequentEmojis } = useFrequentEmojis(nickname);

  // Mood Reactor hook - pass MY typing (selfTyping), not partner's typing
  const { isReactorActive, handleReactorComplete } = useMoodReactor({
    userMood,
    otherUserMood,
    nickname,
    selfTyping,
    lastMessageTimestamp: msgs.length > 0 ? msgs[msgs.length - 1].ts : null
  });

  // Hug detection hook
  const { pendingHugFrom, isPendingHug } = useHugDetection({
    messages: msgs,
    nickname,
    onHugSuccess: async () => {
      // Send system message for successful hug
      const partnerName = nickname === 'Vishwa' ? 'Ammu' : 'Vishwa';
      const hugMessage = `You and ${partnerName} were hugged 🫂 Have a great chat!`;
      await send(hugMessage, 'system');
    }
  });

  // Last seen tracking
  const otherUser = nickname === 'Vishwa' ? 'Ammu' : 'Vishwa';
  const { otherUserLastSeen, isOtherUserOnline, connectionStatus } = useLastSeen({
    userId: nickname,
    otherUserId: otherUser
  });

  // Reset camera when exiting Chat3
  useEffect(() => {
    return () => {
      if (isCameraOn) {
        console.log('🚪 Exiting Chat3, turning off camera...');
        setCameraOff();
      }
    };
  }, [isCameraOn, setCameraOff]);

  const handleAIClick = () => {
    onSwitchToAIChat();
  };

  const handleTClick = () => {
    setUseBlackText(prev => !prev);
  };

  const handleMoodClick = () => {
    onSwitchToChat2();
  };

  const handleMemoryClick = () => {
    if (onOpenMemory) {
      onOpenMemory();
    }
  };

  const handleOpenMoodPicker = () => {
    setShowMoodPicker(true);
  };

  const handleCloseMoodPicker = () => {
    setShowMoodPicker(false);
  };

  const handleSelectMood = async (emoji: string) => {
    try {
      await setMood(emoji);
    } catch (error) {
      alert("Couldn't update mood. Try again.");
    }
  };

  const handleDeleteMood = async () => {
    try {
      await deleteMood();
    } catch (error) {
      alert("Couldn't delete mood. Try again.");
    }
  };

  const handleReplyToMood = (emoji: string, partnerNickname: string) => {
    setReplyToMood({ emoji, partnerNickname });
  };

  const handleCancelReplyToMood = () => {
    setReplyToMood(null);
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);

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

  // Real-time typing listener (partner's typing)
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 3;
    
    const setupTypingListener = () => {
      const unsubscribe = onSnapshot(
        doc(lastSeenDb, 'typing', otherUser),
        (docSnap) => {
          retryCount = 0;
          if (!docSnap.exists()) {
            setIsTyping(false);
            return;
          }

          const data = docSnap.data();
          const isTypingRemote = data.isTyping;
          const timestamp = data.timestamp?.toDate?.() ?? new Date();
          const now = new Date();

          const isStillTyping = isTypingRemote && now.getTime() - timestamp.getTime() < 3000;
          setIsTyping(isStillTyping);
        },
        (error) => {
          console.error('Error listening to typing status:', error);
          setIsTyping(false);
          
          if (retryCount < maxRetries) {
            retryCount++;
            const retryDelay = Math.pow(2, retryCount) * 1000;
            console.log(`🔄 Retrying typing listener in ${retryDelay}ms (attempt ${retryCount})`);
            setTimeout(setupTypingListener, retryDelay);
          }
        }
      );

      return unsubscribe;
    };
    
    const unsubscribe = setupTypingListener();
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [otherUser]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const timeout = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);

    return () => clearTimeout(timeout);
  }, [msgs]);

  // Locally expire selfTyping after 3s of inactivity
  useEffect(() => {
    if (!selfTyping) return;
    const t = setTimeout(() => setSelfTyping(false), 3000);
    return () => clearTimeout(t);
  }, [selfTyping]);

  const sendMessageNotification = async (messageText: string) => {
    const shouldSendNotification = nickname === "Ammu" && !isOtherUserOnline;
    
    if (shouldSendNotification) {
      console.log('🔔 Vishwa is offline, sending WhatsApp notification immediately');
      try {
        await fetch(`${BACKEND_URL}/send-whatsapp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: messageText,
            sender: nickname,
            recipient: "Vishwa",
            timestamp: new Date().toISOString()
          }),
        });
        console.log('✅ WhatsApp notification sent successfully');
      } catch (err) {
        console.error("❌ WhatsApp notification failed:", err);
        setTimeout(async () => {
          try {
            await fetch(`${BACKEND_URL}/send-whatsapp`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                message: `[RETRY] ${messageText}`,
                sender: nickname,
                recipient: "Vishwa",
                timestamp: new Date().toISOString()
              }),
            });
            console.log('✅ WhatsApp notification retry successful');
          } catch (retryErr) {
            console.error("❌ WhatsApp notification retry failed:", retryErr);
          }
        }, 2000);
      }
    } else {
      console.log('ℹ️ No notification needed - Vishwa is online or sender is not Ammu');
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
    try {
      await deleteMessage(messageId);
    } catch (error) {
      console.error('Failed to delete message:', error);
      alert('Failed to delete message. Please try again.');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollButton(false);
  };

  // Check if device is mobile
  const isMobile = () => {
    return window.innerWidth < 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  };

  const handleEmojiButtonClick = () => {
    if (!isMobile()) {
      setShowEmojiPicker(!showEmojiPicker);
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    const textarea = textareaRef.current;
    
    if (textarea) {
      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const currentMessage = message;
      const newMessage = currentMessage.slice(0, start) + emoji + currentMessage.slice(end);
      
      setMessage(newMessage);
      
      setTimeout(() => {
        const newCursorPosition = start + emoji.length;
        textarea.setSelectionRange(newCursorPosition, newCursorPosition);
        textarea.focus();
      }, 0);
    } else {
      setMessage(prev => prev + emoji);
    }
  };

  // Handle emoji insert from mini bar
  const handleEmojiInsert = (emoji: string) => {
    handleEmojiSelect(emoji);
  };

  // Helper function to extract emojis from text
  const extractEmojisFromText = (text: string): string[] => {
    const emojiRegex = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    return text.match(emojiRegex) || [];
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedImage) {
      await handleSendImage();
    } else if (selectedVideo) {
      await handleSendVideo();
    } else if (selectedFile) {
      await handleSendFile();
    } else if (message.trim()) {
      const textToSend = message.trim();
      setMessage('');
      setReplyTo(null);
      setReplyToMood(null);
      setSelfTyping(false);
      stopTyping();

      let finalTextToSend = textToSend;
      if (nickname !== 'Vishwa' && nickname !== 'Ammu') {
        finalTextToSend = `🤖 ${textToSend}`;
      }

      const moodMetadata = replyToMood ? {
        moodEmoji: replyToMood.emoji,
        moodOwnerUserId: replyToMood.partnerNickname === 'Vishwa' ? 'Vishwa' : 'Ammu',
        moodSetAt: new Date(),
        isReplyToMood: true
      } : undefined;

      try {
        await send(finalTextToSend, 'text', undefined, undefined, moodMetadata, replyTo);
        await sendMessageNotification(finalTextToSend);
        
        const emojisInMessage = extractEmojisFromText(finalTextToSend);
        if (emojisInMessage.length > 0) {
          updateFrequentEmojis(emojisInMessage);
        }
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    }
  };

  useEffect(() => {
    if (msgs.length > 0) {
      const latestMessage = msgs[msgs.length - 1];
      if (latestMessage.text?.includes('😘') && latestMessage.by === 'Vishwa' && nickname === 'Ammu') {
        setShowKissRain(true);
      }
    }
  }, [msgs, nickname]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImagePreview(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendImage = async () => {
    if (selectedImage && !isUploading) {
      setIsUploading(true);
      try {
        const timestamp = Date.now();
        const fileName = `${nickname}_${timestamp}_${selectedImage.name}`;

        const imageUrl = await uploadImageToSupabase(selectedImage, fileName);

        await send('', 'image', imageUrl, fileName, undefined, replyTo);
        await sendMessageNotification(`📷 ${nickname} sent a photo`);

        setSelectedImage(null);
        setImagePreview(null);
        setReplyTo(null);
      } catch (error) {
        console.error('Image upload failed:', error);
        alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleCancelImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleVideoSelect = (file: File) => {
    setSelectedVideo(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setVideoPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSendVideo = async () => {
    if (selectedVideo && !isUploading) {
      setIsUploading(true);
      try {
        const timestamp = Date.now();
        const fileName = `${nickname}_${timestamp}_${selectedVideo.name}`;

        const videoUrl = await uploadVideoToSupabase(selectedVideo, fileName);

        await send('', 'video', undefined, fileName, undefined, replyTo, videoUrl);
        await sendMessageNotification(`🎥 ${nickname} sent a video`);

        setSelectedVideo(null);
        setVideoPreview(null);
        setReplyTo(null);
      } catch (error) {
        console.error('Video upload failed:', error);
        alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleCancelVideo = () => {
    setSelectedVideo(null);
    setVideoPreview(null);
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFilePreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSendFile = async () => {
    if (selectedFile && !isUploading) {
      setIsUploading(true);
      try {
        const timestamp = Date.now();
        const fileName = `${nickname}_${timestamp}_${selectedFile.name}`;

        const fileUrl = await uploadFileToSupabase(selectedFile, fileName);

        await send('', 'file', undefined, selectedFile.name, undefined, replyTo, undefined, fileUrl, selectedFile.type);
        await sendMessageNotification(`📄 ${nickname} sent a file: ${selectedFile.name}`);

        setSelectedFile(null);
        setFilePreview(null);
        setReplyTo(null);
      } catch (error) {
        console.error('File upload failed:', error);
        alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleCancelFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
  };

  const handleCancelReply = () => {
    setReplyTo(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    const active = !!value.trim();
    setSelfTyping(active);

    if (active) {
      handleTyping(); // updates Firestore for partner
    } else {
      stopTyping();
    }
  };

  // Get placeholder text based on reply state
  const getPlaceholderText = () => {
    if (replyToMood) {
      return `Reply to ${replyToMood.partnerNickname}'s mood...`;
    }
    return "Type your message...";
  };

  const handleClearOrDelete = () => {
    if (selectedMessageForDelete) {
      deleteMessage(selectedMessageForDelete);
      setSelectedMessageForDelete(null);
    } else {
      if (window.confirm(`Are you sure ${nickname} wants to delete all messages?`)) {
        clear();
      }
    }
  };

  const formatMessageTime = (timestamp: any) => {
    if (!timestamp) return '';

    const messageDate = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const istOffset = 5.5 * 60 * 60 * 1000;
    const messageIST = new Date(messageDate.getTime() + istOffset);
    const nowIST = new Date(new Date().getTime() + istOffset);

    const todayStartIST = new Date(nowIST);
    todayStartIST.setHours(0, 0, 0, 0);

    const isToday = messageIST >= todayStartIST;

    if (isToday) {
      return messageIST.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC'
      });
    } else {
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

  // Mic visibility logic: visible when no message/attachments OR when recording
  const micVisible = (!message.trim() && !selectedImage && !selectedVideo && !selectedFile) || isRecording;

  // Send the recorded voice message
  const handleSendVoiceMessage = async (voiceBlob: Blob) => {
    if (isUploading) return;
    setIsUploading(true);
    try {
      const timestamp = Date.now();
      const fileName = `${nickname}_${timestamp}_voice.webm`;
      const voiceFile = new File([voiceBlob], fileName, { type: 'audio/webm' });

      const fileUrl = await uploadFileToSupabase(voiceFile, fileName);

      await send('', 'file', undefined, fileName, undefined, replyTo, undefined, fileUrl, 'audio/webm');
      await sendMessageNotification(`🎤 ${nickname} sent a voice message`);

      resetRecording();
      setReplyTo(null);
    } catch (error) {
      console.error('Voice upload failed:', error);
      alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
    } finally {
      setIsUploading(false);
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
      <div className="absolute inset-0 bg-black/10"></div>
      
      <KissEmojiRain show={showKissRain} onComplete={() => setShowKissRain(false)} />
      <MoodReactor isActive={isReactorActive} onComplete={handleReactorComplete} />

      {isCameraOn && (
        <CameraButton 
          isCameraOn={isCameraOn}
          toggleCamera={toggleCamera}
          isLoading={isCameraLoading}
          faceCount={faceCount}
        />
      )}

      <div className="fixed top-0 left-0 right-0 bg-transparent backdrop-blur-md px-4 py-4 z-50 shadow-lg border-b border-white/30 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)]">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
{isOtherUserOnline ? (
  <span className="w-17 h-17 sm:w-8 sm:h-8  text-red-500">
    ❣
  </span>
) : (
  <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-white flex-shrink-0 fill-white" />
)}

              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-bold text-white truncate">
                  VIS & NAV
                </h1>
                <PresenceIndicator
                  isOnline={isOtherUserOnline}
                  lastSeen={otherUserLastSeen}
                  connectionStatus={connectionStatus}
                  className="text-xs text-white"
                />
              </div>
            </div>
            
            <div className="hidden sm:block flex-shrink-0">
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={handleMoodClick}
                  className="text-xs font-medium text-blue-200 hover:text-white transition-colors cursor-pointer"
                >
                  Moods
                </button>
                <MoodDisplay
                  userMood={userMood}
                  otherUserMood={otherUserMood}
                  nickname={nickname}
                  onOpenPicker={handleOpenMoodPicker}
                  onReplyToMood={handleReplyToMood}
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-2 flex-shrink-0">
              <button
                onClick={handleAIClick}
                className="px-3 py-2 sm:px-3 sm:py-2 rounded-full text-sm sm:text-xs font-semibold bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                title="Switch to AI Chat"
              >
                AI
              </button>

              <button
                onClick={handleMemoryClick}
                className="px-3 py-2 sm:px-3 sm:py-2 rounded-full text-sm sm:text-xs font-semibold bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors"
                title="Open Memory"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              
              <button
                onClick={handleClearOrDelete}
                className={`px-3 py-2 sm:px-3 sm:py-2 rounded-full text-sm sm:text-xs font-semibold transition-colors ${
                  selectedMessageForDelete
                    ? 'bg-red-100 text-red-600 hover:bg-red-200'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-200'
                }`}
                title={selectedMessageForDelete ? "Delete selected message" : "Clear all messages"}
              >
                🗑️
              </button>

              <button
                onClick={onLogout}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-gray-200 text-gray-700 hover:bg-gray-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Exit</span>
              </button>

              <button
                onClick={onLogout}
                className="sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-full bg-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-200 transition-colors"
                title="Exit"
              >
                <LogOut className="w-5 h-5" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          <div className="sm:hidden flex justify-center mt-3 pb-1">
            <button
              onClick={handleMoodClick}
              className="text-xs font-medium text-blue-200 hover:text-white transition-colors cursor-pointer"
            >
              Moods
            </button>
          </div>
        </div>
      </div>

      <div className="sm:hidden fixed top-16 left-0 right-0 z-40 flex justify-center px-4">
        <div className="flex justify-center">
          <div className="bg-transparent backdrop-blur-sm rounded-b-3xl px-6 py-2 shadow-lg border border-white/30 border-t-0 mt-4">
            <div className="flex justify-center mb-1">
              <span className="text-xs font-medium text-blue-200">Moods</span>
            </div>
            <MoodDisplay
              userMood={userMood}
              otherUserMood={otherUserMood}
              nickname={nickname}
              onOpenPicker={handleOpenMoodPicker}
              onReplyToMood={handleReplyToMood}
            />
          </div>
        </div>
      </div>

      <div
        ref={messagesContainerRef}
        className="pt-20 sm:pt-20 pb-32 max-w-4xl mx-auto p-4 relative z-10 h-screen overflow-y-auto"
        style={{ paddingTop: window.innerWidth < 640 ? '180px' : '80px' }}
      >
        {loading && (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📚</div>
            <p className="text-white">Loading messages...</p>
          </div>
        )}
        <div className="space-y-2">
         {msgs.length === 0 ? (
  <div className="text-center py-12">
    <div className="text-6xl mb-4">📚💬</div>
    <p className="text-white italic">Start your study discussion here...</p>
  </div>
) : (
  msgs.map((msg: any) => {
    const isOwn = msg.by === nickname;
    const isAudio =
      (msg.mimeType && msg.mimeType.startsWith('audio/')) ||
      (msg.fileUrl && /\.(webm|mp3|m4a|ogg|wav)$/i.test(msg.fileUrl)) ||
      (msg.fileName && /\.(webm|mp3|m4a|ogg|wav)$/i.test(msg.fileName)) ||
      msg.type === 'audio';

    if (isAudio && (msg.fileUrl || msg.audioUrl)) {
      const src = msg.audioUrl || msg.fileUrl;
      return (
        <RobotCloudChat3
          key={msg.id}
          messageId={msg.id}
          text=""
          audioUrl={src}
          isOwn={isOwn}
          isUser={isOwn}
          isAI={msg.by !== nickname && (msg.text?.startsWith('🤖') || msg.by === 'AI')}
          type="voice"
          currentUserNickname={nickname}
          timestamp={formatMessageTime(msg.ts)}
          useBlackText={useBlackText}
          onReply={handleReply}
          onDelete={handleDeleteMessage}
          replyTo={msg.replyTo}
          msg={msg}
        />
      );
    }

    return (
      <RobotCloudChat3
        key={msg.id}
        messageId={msg.id}
        text={msg.text}
        imageUrl={msg.imageUrl}
        videoUrl={msg.videoUrl}
        fileUrl={msg.fileUrl}
        fileName={msg.fileName}
        mimeType={msg.mimeType}
        isOwn={isOwn}
        isUser={isOwn}
        isAI={msg.by !== nickname && (msg.text?.startsWith('🤖') || msg.by === 'AI')}
        type={msg.type}
        currentUserNickname={nickname}
        timestamp={formatMessageTime(msg.ts)}
        useBlackText={useBlackText}
        onReply={handleReply}
        onDelete={handleDeleteMessage}
        replyTo={msg.replyTo}
        msg={msg}
      />
    );
  })
)}
          {isTyping && (
            <TypingIndicatorChat3 nickname={otherUser} currentUserNickname={nickname} />
          )}
          <div ref={messagesEndRef} />
          <div className="h-24"></div>
        </div>
      </div>

      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="fixed bottom-32 right-6 mb-4 bg-[#4A6FA5] text-white p-3 rounded-full shadow-lg hover:bg-[#3A5F95] transition-all z-40"
          title="Scroll to latest message"
        >
          💘
        </button>
      )}

      {imagePreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-4 max-w-md w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-800">Send Image</h3>
              <button onClick={handleCancelImage} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <img src={imagePreview} alt="Preview" className="w-full h-auto rounded-xl mb-4 max-h-64 object-cover" />
            <div className="flex gap-3">
              <button onClick={handleCancelImage} className="flex-1 px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={handleSendImage} disabled={isUploading} className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white">
                {isUploading ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}

      <VideoPreviewModal
        videoFile={selectedVideo}
        videoPreview={videoPreview}
        isOpen={!!videoPreview}
        onClose={handleCancelVideo}
        onSend={handleSendVideo}
        isUploading={isUploading}
      />

      <FilePreviewModal
        file={selectedFile}
        filePreview={filePreview}
        isOpen={!!filePreview}
        onClose={handleCancelFile}
        onSend={handleSendFile}
        isUploading={isUploading}
      />

      {/* Voice message preview modal */}
      {audioUrl && audioBlob && !isRecording && (
        <VoiceMessagePreview
          audioUrl={audioUrl}
          audioBlob={audioBlob}
          onSend={handleSendVoiceMessage}
          onDelete={resetRecording}
        />
      )}

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 bg-transparent p-4 z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        {replyToMood && (
          <ReplyToMoodPill
            emoji={replyToMood.emoji}
            partnerNickname={replyToMood.partnerNickname}
            onCancel={handleCancelReplyToMood}
          />
        )}

        {replyTo && (
          <div className="bg-blue-100 p-2 mb-1 rounded relative text-sm text-gray-800">
            <span className="font-bold text-blue-800">Replying to {replyTo.by} </span>
            <div className="truncate max-w-xs">
              {replyTo.text.split(' ').slice(0, 5).join(' ')}
              {replyTo.text.split(' ').length > 8 && '...'}
            </div>
            <button
              className="absolute top-1 left-1/2 transform -translate-x-1/2 text-gray-500 hover:text-gray-700"
              onClick={() => setReplyTo(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
          <div className="flex gap-3 items-end">
            <InstagramPlusButton
              onImageSelect={(file) => {
                setSelectedImage(file);
                const reader = new FileReader();
                reader.onload = (ev) => {
                  setImagePreview(ev.target?.result as string);
                };
                reader.readAsDataURL(file);
              }}
              onVideoSelect={handleVideoSelect}
              onFileSelect={handleFileSelect}
              theme="chat3"
            />
            
            {!isMobile() && (
              <div className="relative">
                <button
                  ref={emojiButtonRef}
                  type="button"
                  onClick={handleEmojiButtonClick}
                  className={`p-3 rounded-full transition-all duration-200 shadow-lg hover:shadow-xl ${
                    showEmojiPicker 
                      ? 'bg-[#4A90E2] text-white' 
                      : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                  title="Add emoji"
                >
                  <Smile className="w-5 h-5" />
                </button>
                
                <EmojiPicker
                  isOpen={showEmojiPicker}
                  onClose={() => setShowEmojiPicker(false)}
                  onEmojiClick={handleEmojiSelect}
                  buttonRef={emojiButtonRef}
                />
              </div>
            )}
            
            <div className="flex-1">
              <EmojiMiniBar
                userId={nickname}
                currentText={message}
                onEmojiInsert={handleEmojiInsert}
                className="pl-0"
              />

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

              {/* Textarea with mic inside */}
              <div className="relative">
                <textarea
                  value={message}
                  onChange={handleInputChange}
                  placeholder={getPlaceholderText()}
                  className={`w-full px-4 py-3 rounded-2xl focus:ring-2 focus:ring-blue-100 outline-none resize-none transition-all bg-white shadow-sm text-black placeholder-black overflow-y-auto ${micVisible ? 'pr-12' : ''}`}
                  rows={1}
                  style={{
                    minHeight: '48px',
                    maxHeight: '120px',
                    height: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain'
                  }}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck="false"
                  ref={(el) => {
                    textareaRef.current = el;
                    if (el) {
                      el.style.height = 'auto';
                      el.style.height = Math.min(el.scrollHeight, 120) + 'px';
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    } else if (e.key === 'Escape') {
                      setSelfTyping(false);
                      stopTyping();
                      if (replyToMood) {
                        handleCancelReplyToMood();
                      }
                    }
                  }}
                  onBlur={() => {
                    setSelfTyping(false);
                    stopTyping();
                  }}
                />

                {/* Mic button inside textarea */}
                <div className="absolute bottom-2 right-2 z-10">
                  <VoiceRecordButton
                    isRecording={isRecording}
                    recordingTime={recordingTime}
                    onStartRecording={startRecording}
                    onStopRecording={stopRecording}
                    isVisible={micVisible}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!message.trim() && !selectedImage && !selectedVideo && !selectedFile}
              className="bg-[#F5A623] text-white p-3 rounded-full hover:bg-[#E09612] disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl z-10"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
      </div>

      <MoodPicker
        isOpen={showMoodPicker}
        onClose={handleCloseMoodPicker}
        onSelectMood={handleSelectMood}
        onDeleteMood={handleDeleteMood}
        currentMood={userMood?.emoji}
      />

      {process.env.NODE_ENV === 'development' && (
        <PresenceDebugPanel
          userId={nickname}
          isOtherUserOnline={isOtherUserOnline}
          otherUserLastSeen={otherUserLastSeen}
          connectionStatus={connectionStatus}
        />
      )}

      <div className={`fixed inset-0 pointer-events-none overflow-hidden transition-opacity duration-500 ${showKissRain || isReactorActive ? 'opacity-0' : 'opacity-100'}`}>
        <div className="absolute top-20 left-10 text-pink-300 text-3xl animate-bounce">💓</div>
        <div className="absolute top-32 right-20 text-red-300 text-2xl animate-pulse">💕</div>
        <div className="absolute bottom-20 right-16 text-orange-300 text-2xl animate-pulse">👩‍❤️‍👨</div>
        <div className="absolute top-32 right-20 text-red-300 text-2xl animate-pulse">💋</div>
        <div className="absolute bottom-40 left-32 text-yellow-300 text-4xl animate-bounce">🫂</div>
        <div className="absolute bottom-20 right-16 text-orange-300 text-2xl animate-pulse">🥰</div>  
      </div>
    </div>
  );
}

export default Chat3;