import React, { useState, useEffect } from 'react';
import { onSnapshot, doc } from 'firebase/firestore';
import { lastSeenDb } from '../firebase-lastseen';

interface TypingIndicatorProps {
  nickname: string;
  currentUserNickname?: string;
}

function TypingIndicator({ nickname, currentUserNickname }: TypingIndicatorProps) {
  const [dots, setDots] = useState(1);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [partnerContext, setPartnerContext] = useState('chat2');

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
      if (snap.exists()) setPartnerContext(snap.data().currentChat || 'chat2');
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

  if (!isPartnerTyping) return null;

  return (
    <div className="flex justify-start mb-6 mt-4" style={{ minHeight: '60px' }}>
      <div className="flex items-end gap-2">
        <div className="text-lg">
          {nickname === 'Vishwa' ? '👨‍⚕️' : nickname === 'Ammu' ? '👩‍⚕️' : '🤖'}
        </div>
        <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl px-3 py-2 shadow-lg border border-gray-200">
          {Array.from({ length: dots }, (_, i) => (
            <span key={i} className="text-lg animate-pulse">🩺</span>
          ))}
        </div>
        {partnerContext === 'chat3' && (
          <span className="text-xs text-gray-400 mt-1 px-2">typing from chat3...</span>
        )}
      </div>
    </div>
  );
}

export default TypingIndicator;
