import React from 'react';

interface MessageSeenDotsProps {
  messageId: string;
  senderId: string;
  currentUserId: string;
  seenBy?: string[];
  timestamp?: string;
}

function MessageSeenDots({ 
  messageId, 
  senderId, 
  currentUserId, 
  seenBy = [],
  timestamp 
}: MessageSeenDotsProps) {
  // Only show dots for messages sent by current user
  if (senderId !== currentUserId) {
    return null;
  }

  // Determine if message has been seen by the other user
  const otherUser = currentUserId === 'Vishwa' ? 'Ammu' : 'Vishwa';
  const isSeenByOther = seenBy.includes(otherUser);

  return (
    <div className="flex items-center justify-end gap-1 mt-1">
      {/* Two dots indicating message status */}
      <div className="flex gap-0.5">
        <div 
          className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
            isSeenByOther ? 'bg-green-600' : 'bg-gray-400'
          }`}
          title={isSeenByOther ? 'Seen' : 'Sent'}
        />
        <div 
          className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
            isSeenByOther ? 'bg-green-600' : 'bg-gray-400'
          }`}
          title={isSeenByOther ? 'Seen' : 'Sent'}
        />
      </div>
      
      {/* Timestamp */}
      {timestamp && (
        <span className="text-xs text-gray-400 ml-1">
          {timestamp}
        </span>
      )}
    </div>
  );
}

export default MessageSeenDots;