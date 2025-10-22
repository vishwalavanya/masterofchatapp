import React, { useState, useEffect } from 'react';
import { onSnapshot, doc } from 'firebase/firestore';
import { lastSeenDb } from '../firebase-lastseen';

interface TypingIndicatorChat3Props {
  nickname: string;
  currentUserNickname?: string;
}

function TypingIndicatorChat3({ nickname, currentUserNickname }: TypingIndicatorChat3Props) {
  const [dots, setDots] = useState(1);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [partnerContext, setPartnerContext] = useState('chat3');

  useEffect(() => {
    if (!currentUserNickname) return;

    const partnerNickname = currentUserNickname === 'Vishwa' ? 'Ammu' : 'Vishwa';

    const unsubTyping = onSnapshot(doc(lastSeenDb, 'typing', partnerNickname), (snap) => {
      if (!snap.exists()) return setIsPartnerTyping(false);
      const data = snap.data();
      const sessions = data.sessions || {};
      const now = Date.now();

      const active = Object.values(sessions).some((s: any) => {
        return s.isTyping && now - s.timestamp < 6000;
      });

      setIsPartnerTyping(active);
    });

    const unsubContext = onSnapshot(doc(lastSeenDb, 'userContext', partnerNickname), (snap) => {
      if (snap.exists()) setPartnerContext(snap.data().currentChat || 'chat3');
    });

    return () => {
      unsubTyping();
      unsubContext();
    };
  }, [currentUserNickname]);

  useEffect(() => {
    const interval = setInterval(() => setDots((d) => (d >= 3 ? 1 : d + 1)), 500);
    return () => clearInterval(interval);
  }, []);

  const getProfileImage = () =>
    nickname === 'Vishwa'
      ? 'https://i.postimg.cc/wTrF15j3/Whats-App-Image-2025-08-14-at-22-29-55-ed72594e.jpg'
      : 'https://i.postimg.cc/DfjPNQs5/Whats-App-Image-2025-08-14-at-22-29-47-635f15fb.jpg';

  if (!isPartnerTyping) return null;

  return (
    <div className="flex justify-start mb-6 mt-4" style={{ minHeight: '60px' }}>
      <div className="flex items-end gap-2">
        <img
          src={getProfileImage()}
          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
          alt="profile"
        />
        <div className="bg-[#FFD87A] rounded-2xl px-3 py-2 shadow-lg border border-gray-200">
          {Array.from({ length: dots }, (_, i) => (
            <span key={i} className="text-lg animate-pulse">❤️</span>
          ))}
        </div>
        {partnerContext === 'chat2' && (
          <span className="text-xs text-gray-600 mt-1 px-2">typing from chat2...</span>
        )}
      </div>
    </div>
  );
}

export default TypingIndicatorChat3;
