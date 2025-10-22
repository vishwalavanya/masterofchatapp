import { useState, useEffect, useRef } from 'react';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { MoodData } from './useMood';

interface UseMoodReactorProps {
  userMood: MoodData | null;
  otherUserMood: MoodData | null;
  nickname: string;
  selfTyping: boolean;
  lastMessageTimestamp?: number;
}

export function useMoodReactor({
  userMood,
  otherUserMood,
  nickname,
  selfTyping,
  lastMessageTimestamp
}: UseMoodReactorProps) {
  const [isReactorActive, setIsReactorActive] = useState(false);
  const [hasSeenReactor, setHasSeenReactor] = useState(false);

  const sessionId = useRef(Math.random().toString(36).substring(7));
  const lastMood = useRef<string | null>(null);

  // 🔹 Listen to reactor status from Firestore
  useEffect(() => {
    const ref = doc(db, 'moodReactorStatus', nickname);
    const unsubscribe = onSnapshot(
      ref,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setHasSeenReactor(!!data.completed);
          lastMood.current = data.lastMood || null;
        } else {
          setHasSeenReactor(false);
          lastMood.current = null;
        }
      },
      (error) => {
        console.error('Error listening to reactor status:', error);
        setHasSeenReactor(false);
      }
    );

    return unsubscribe;
  }, [nickname]);

  // 🔹 Reset when user changes mood
  useEffect(() => {
    const resetStatus = async () => {
      if (!userMood?.emoji) return;

      if (lastMood.current !== userMood.emoji) {
        try {
          await setDoc(
            doc(db, 'moodReactorStatus', nickname),
            {
              lastMood: userMood.emoji,
              completed: false,
              timestamp: serverTimestamp(),
            },
            { merge: true }
          );
          lastMood.current = userMood.emoji;
        } catch (error) {
          console.error('Error resetting mood reactor status:', error);
        }
      }
    };

    resetStatus();
  }, [nickname, userMood?.emoji]);

  // 🔹 Main trigger logic
  useEffect(() => {
    const checkMoodReactor = async () => {
      try {
        if (!userMood?.emoji || !otherUserMood?.emoji) return;
        if (userMood.emoji !== otherUserMood.emoji) return;

        // Excluded moods
        const excludedMoods = ['😡', '🤒', '🥺'];
        if (excludedMoods.includes(userMood.emoji)) return;

        // Already seen this mood → skip
        if (hasSeenReactor && lastMood.current === userMood.emoji) return;

        // Skip while typing
        if (selfTyping) return;

        // ✅ Trigger MoodReactor
        await setDoc(
          doc(db, 'moodReactorStatus', nickname),
          {
            lastMood: userMood.emoji,
            completed: true,
            timestamp: serverTimestamp(),
            sessionId: sessionId.current,
          },
          { merge: true }
        );

        console.log('🎉 MoodReactor triggered for mood:', userMood.emoji);
        setIsReactorActive(true);
      } catch (error) {
        console.error('Error checking mood reactor:', error);
      }
    };

    checkMoodReactor();
  }, [userMood, otherUserMood, nickname, selfTyping, hasSeenReactor, lastMessageTimestamp]);

  const handleReactorComplete = () => {
    setIsReactorActive(false);
  };

  return {
    isReactorActive,
    handleReactorComplete,
  };
}
