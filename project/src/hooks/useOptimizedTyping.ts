// useOptimizedTyping.ts
import { useRef, useCallback, useEffect } from 'react';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { lastSeenDb } from '../firebase-lastseen';

export function useOptimizedTyping(nickname: string) {
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
  const sessionId = useRef<string>(
    (typeof crypto !== 'undefined' && (crypto as any).randomUUID)
      ? (crypto as any).randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const typingRef = doc(lastSeenDb, 'typing', nickname);

  const writeTyping = useCallback(async (isTyping: boolean) => {
    try {
      const snap = await getDoc(typingRef);
      const prevSessions = snap.exists() ? snap.data().sessions || {} : {};
      const newSessions = {
        ...prevSessions,
        [sessionId.current]: {
          isTyping,
          timestamp: Date.now(),
          device: /Mobi|Android|iPhone/i.test(navigator.userAgent)
            ? 'mobile'
            : 'desktop',
        },
      };

      await setDoc(typingRef, { sessions: newSessions }, { merge: true });
    } catch (err) {
      console.error('🔥 Error writing typing status:', err);
    }
  }, [typingRef]);

  const handleTyping = useCallback(() => {
    writeTyping(true);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      writeTyping(false);
    }, 2000);
  }, [writeTyping]);

  const stopTyping = useCallback(() => {
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    writeTyping(false);
  }, [writeTyping]);

  useEffect(() => {
    reconnectTimeout.current = setTimeout(() => {
      writeTyping(false);
    }, 30 * 60 * 1000); // refresh every 30 min

    return () => {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
      writeTyping(false);
    };
  }, [writeTyping]);

  return { handleTyping, stopTyping };
}
