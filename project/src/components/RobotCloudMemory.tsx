import React, { useState } from 'react';
import { Trash2, Reply } from 'lucide-react';
import ImagePreviewModal from './ImagePreviewModal';
import DeleteConfirmationModal from './DeleteConfirmationModal';
import { useMemory } from '../hooks/useMemory';

interface RobotCloudMemoryProps {
  messageId: string;
  text: string;
  imageUrl?: string;
  fileName?: string;
  isOwn: boolean;
  isUser: boolean;
  isAI: boolean;
  type?: string;
  currentUserNickname?: string;
  timestamp?: string;
  useBlackText?: boolean;
  replyTo?: { id: string; text: string; by: string } | null;
  msg?: any;
  originalSender: string;
  onRemoveFromMemory?: (messageId: string) => void;
}

function RobotCloudMemory({
  messageId,
  text,
  imageUrl,
  fileName,
  isOwn,
  isUser,
  isAI,
  type = 'text',
  currentUserNickname,
  timestamp,
  useBlackText = false,
  replyTo,
  msg,
  originalSender,
  onRemoveFromMemory
}: RobotCloudMemoryProps) {
  const [showImageModal, setShowImageModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { removeFromMemory } = useMemory(currentUserNickname as 'Vishwa' | 'Ammu');

  const handleImageClick = () => {
    if (imageUrl && type === 'image') {
      setShowImageModal(true);
    }
  };

  const handleDeleteFromMemory = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering image modal
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    
    setIsDeleting(true);
    try {
      await removeFromMemory(messageId);
      if (onRemoveFromMemory) {
        onRemoveFromMemory(messageId);
      }
    } catch (error) {
      console.error('Error removing from memory:', error);
      alert('Failed to remove from memory. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const calculateTimestampWidth = () => {
    if (!timestamp) return 0;
    const charWidth = 6;
    const timestampWidth = timestamp.length * charWidth;
    const gap = 4;
    return timestampWidth + gap;
  };

  const calculateTextWidth = () => {
    if (type === 'image') return 200;
    const avgCharWidth = 7;
    const lines = text.split('\n');
    const maxLineLength = Math.max(...lines.map(line => line.length));
    return Math.min(maxLineLength * avgCharWidth, 260);
  };

  const calculateReplyWidth = () => {
    if (!replyTo) return 0;
    const avgCharWidth = 6;
    const replyTextLength = replyTo.text.length > 50 ? 50 : replyTo.text.length;
    return Math.min(replyTextLength * avgCharWidth + 40, 260);
  };

  const getOptimalBubbleWidth = () => {
    const textWidth = calculateTextWidth();
    const timestampWidth = calculateTimestampWidth();
    const replyWidth = calculateReplyWidth();
    const padding = 24;
    const minWidthForTimestamp = timestampWidth + padding + 8;
    const optimalWidth = Math.max(textWidth + padding, replyWidth + padding, minWidthForTimestamp);
    return Math.min(Math.max(optimalWidth, 120), 300);
  };

  // Get profile image based on original sender
  const getProfileImage = () => {
    if (!isOwn) {
      if (originalSender === 'Vishwa') {
        return 'https://i.postimg.cc/wTrF15j3/Whats-App-Image-2025-08-14-at-22-29-55-ed72594e.jpg';
      } else if (originalSender === 'Ammu') {
        return 'https://i.postimg.cc/SRGbptyj/Whats-App-Image-2025-08-15-at-22-32-21-9e7fdfe7.jpg';
      }
    }
    return null;
  };

  const profileImage = getProfileImage();

  // Memory page uses Chat3 colors
  const bgColor = isOwn ? 'bg-[#2F4F6F] border-none' : 'bg-[#FFD87A]';
  const textColor = isOwn ? 'text-white' : 'text-[#2F2F2F]';

  const dynamicWidth = getOptimalBubbleWidth();

  return (
    <div 
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4 animate-fade-in`}
      data-message-id={messageId}
    >
      <div className="flex items-end gap-2 max-w-[80vw] sm:max-w-[320px]">
        {!isOwn && profileImage && (
          <img 
            src={profileImage} 
            alt="Profile"
            className="w-8 h-8 rounded-full object-cover mb-1 flex-shrink-0"
          />
        )}

        <div className="flex flex-col">
          {/* Reply preview */}
          {replyTo && (
            <div
              className="flex flex-col text-xs pl-3 pr-3 mb-1 border-l-4 border-r-4 border-blue-400 bg-gray-100 rounded-xl p-1 shadow-md"
              style={{ color: '#374151', maxWidth: `${dynamicWidth}px` }}
            >
              <div className="text-[10px] text-blue-600 font-medium mb-0.5">
                Replying to {replyTo.by}
              </div>
              {msg?.replyTo?.imageUrl ? (
                <img
                  src={msg.replyTo.imageUrl}
                  alt="Reply preview"
                  className="h-10 w-auto rounded object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="text-[11px] leading-tight break-words">
                  {replyTo.text && replyTo.text.length > 50 
                    ? `${replyTo.text.substring(0, 50)}...` 
                    : replyTo.text}
                </div>
              )}
            </div>
          )}

          {/* Message bubble */}
          <div
            className={`message-bubble rounded-2xl px-3 py-2 shadow-md ${isOwn ? 'border-none' : 'border'} relative group ${bgColor} ${textColor} inline-block`}
            style={{ 
              fontSize: "0.85rem", 
              lineHeight: "1.2rem",
              width: `${dynamicWidth}px`,
              minWidth: '120px'
            }}
          >
            {/* Mood reply indicator */}
            {msg?.moodMetadata && (
              <div className="pb-2 mb-2 border-b border-blue-300 bg-blue-50 -mx-3 px-3 py-2 rounded-t-xl">
                <div className="text-xs text-blue-600 flex items-center gap-1 font-medium">
                  <span className="text-sm">{msg.moodMetadata.moodEmoji}</span>
                  <span>
                    {isOwn 
                      ? `You replied to ${msg.moodMetadata.moodOwnerUserId === 'Vishwa' ? 'Vishwa' : 'Ammu'}'s mood`
                      : `${msg.by === 'Vishwa' ? 'Vishwa' : 'Ammu'} replied to your mood`
                    }
                  </span>
                </div>
              </div>
            )}
            
            {type === 'image' && imageUrl ? (
              <div className="pb-2">
                <img
                  src={imageUrl}
                  alt={fileName || 'Shared image'}
                  className="max-w-full h-auto rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={handleImageClick}
                  style={{ maxHeight: '300px', objectFit: 'cover' }}
                />
              </div>
            ) : (
              <div className="pb-2">
                <p className="text-sm whitespace-pre-wrap">
                  {text.split(/(https?:\/\/[^\s]+)/g).map((part, index) =>
                    part.match(/https?:\/\/[^\s]+/) ? (
                      <a
                        key={index}
                        href={part}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`underline break-words ${
                          isOwn ? 'text-blue-200 hover:text-blue-100' : 'text-blue-600 hover:text-blue-800'
                        }`}
                      >
                        {part}
                      </a>
                    ) : (
                      <span key={index}>{part}</span>
                    )
                  )}
                </p>
              </div>
            )}

            {/* Timestamp */}
            <div className="absolute bottom-1 right-2 flex items-center justify-end">
              {timestamp && (
                <span
                  style={{
                    fontSize: '0.55rem',
                    lineHeight: '0.7rem',
                    textShadow: '0 0 2px rgba(0,0,0,0.4)'
                  }}
                  className={`text-xs ${
                    isOwn ? 'text-gray-100' : 'text-gray-700'
                  }`}
                >
                  {timestamp}
                </span>
              )}
            </div>

            {/* Action buttons - same as Chat2/Chat3 (hover to show) */}
            <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
              {/* Reply button (disabled in memory, just for visual consistency) */}
              <button
                disabled
                className="p-1 rounded-full bg-white text-gray-400 cursor-not-allowed opacity-50"
                title="Reply not available in memory"
              >
                <Reply className="w-3 h-3" />
              </button>
              
              {/* Delete button */}
              <button
                onClick={handleDeleteFromMemory}
                disabled={isDeleting}
                className="p-1 rounded-full bg-white hover:bg-gray-200 transition-colors text-black"
                title="Remove from memory"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {imageUrl && (
        <ImagePreviewModal
          imageUrl={imageUrl}
          fileName={fileName || 'Image'}
          isOpen={showImageModal}
          onClose={() => setShowImageModal(false)}
        />
      )}

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        username={currentUserNickname || 'User'}
        messageContent={text || 'Image'}
        messageType={type as 'text' | 'image'}
      />
    </div>
  );
}

export default RobotCloudMemory;