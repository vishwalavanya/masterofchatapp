import { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';

export interface MemoryMessage {
  id: string;
  originalMessageId: string;
  text: string;
  imageUrl?: string;
  fileName?: string;
  type: 'text' | 'image';
  originalSender: string; // Who originally sent the message
  savedBy: string; // Who saved it to memory
  savedAt: any;
  originalTimestamp: any;
  replyTo?: { id: string; text: string; by: string } | null;
  moodMetadata?: any;
}

export function useMemory(nickname: 'Vishwa' | 'Ammu') {
  const [memoryMessages, setMemoryMessages] = useState<MemoryMessage[]>([]);
  const [loading, setLoading] = useState(true);

  // Listen to user's memory messages
  useEffect(() => {
    const memoryRef = collection(db, 'memory', nickname, 'messages');
    const q = query(memoryRef, orderBy('savedAt', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const messages: MemoryMessage[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          messages.push({
            id: doc.id,
            ...data
          } as MemoryMessage);
        });
        setMemoryMessages(messages);
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to memory messages:', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [nickname]);

  // Save message to memory
  const saveToMemory = async (message: any) => {
    try {
      // Filter out undefined values to prevent Firestore errors
      const memoryMessage: any = {
        originalMessageId: message.id,
        type: message.type || 'text',
        originalSender: message.by,
        savedBy: nickname,
        savedAt: serverTimestamp(),
        originalTimestamp: message.ts
      };

      // Only add fields that are not undefined
      if (message.text !== undefined) {
        memoryMessage.text = message.text;
      } else {
        memoryMessage.text = '';
      }

      if (message.imageUrl !== undefined) {
        memoryMessage.imageUrl = message.imageUrl;
      }

      if (message.fileName !== undefined) {
        memoryMessage.fileName = message.fileName;
      }

      if (message.replyTo !== undefined) {
        memoryMessage.replyTo = message.replyTo;
      }

      if (message.moodMetadata !== undefined) {
        memoryMessage.moodMetadata = message.moodMetadata;
      }

      await setDoc(
        doc(db, 'memory', nickname, 'messages', message.id),
        memoryMessage
      );

      return true;
    } catch (error) {
      console.error('Error saving to memory:', error);
      throw error;
    }
  };

  // Remove message from memory
  const removeFromMemory = async (messageId: string) => {
    try {
      await deleteDoc(doc(db, 'memory', nickname, 'messages', messageId));
      return true;
    } catch (error) {
      console.error('Error removing from memory:', error);
      throw error;
    }
  };

  // Check if message is saved in memory
  const isInMemory = (messageId: string) => {
    return memoryMessages.some(msg => msg.originalMessageId === messageId);
  };

  return {
    memoryMessages,
    loading,
    saveToMemory,
    removeFromMemory,
    isInMemory
  };
}