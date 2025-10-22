import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from '../firebase';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { lastSeenDb } from '../firebase-lastseen';

interface PresenceData {
  isOnline: boolean;
  lastSeen: any;
  lastActivity: any;
  deviceInfo?: {
    userAgent: string;
    isMobile: boolean;
    platform: string;
  };
}

interface UseAdvancedPresenceProps {
  userId: string;
  otherUserId: string;
}

export function useAdvancedPresence({ userId, otherUserId }: UseAdvancedPresenceProps) {
  const [isOtherUserOnline, setIsOtherUserOnline] = useState(false);
  const [otherUserLastSeen, setOtherUserLastSeen] = useState<string>('');
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline' | 'connecting'>('connecting');
  
  const heartbeatInterval = useRef<NodeJS.Timeout | null>(null);
  const presenceUpdateTimeout = useRef<NodeJS.Timeout | null>(null);
  const isCurrentlyOnline = useRef(false);
  const lastPresenceUpdate = useRef(0);
  const isPageVisible = useRef(!document.hidden);
  const hasBeenOnline = useRef(false);

  // Detect device information
  const getDeviceInfo = useCallback(() => {
    const userAgent = navigator.userAgent;
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
    const platform = navigator.platform || 'Unknown';
    
    return {
      userAgent,
      isMobile,
      platform
    };
  }, []);

  // Update presence in Firestore with throttling
  const updatePresence = useCallback(async (isOnline: boolean, force: boolean = false) => {
    const now = Date.now();
    
    // Throttle updates to prevent excessive writes (max once every 5 seconds unless forced)
    if (!force && now - lastPresenceUpdate.current < 5000 && isCurrentlyOnline.current === isOnline) {
      return;
    }

    lastPresenceUpdate.current = now;
    isCurrentlyOnline.current = isOnline;

    try {
      console.log(`🔄 Updating presence for ${userId}: ${isOnline ? 'ONLINE' : 'OFFLINE'}`);
      
      const presenceData: PresenceData = {
        isOnline,
        lastSeen: serverTimestamp(),
        lastActivity: serverTimestamp(),
        deviceInfo: getDeviceInfo(),
        clientTimestamp: new Date().toISOString() // Add client timestamp
      };

      await setDoc(doc(lastSeenDb, 'presence', userId), presenceData, { merge: true });
      
      console.log(`🔄 Presence updated for ${userId}: ${isOnline ? 'ONLINE' : 'OFFLINE'}`);
      setConnectionStatus(isOnline ? 'online' : 'offline');
      
      if (isOnline) {
        hasBeenOnline.current = true;
      }
      
      // Also update the old activity system for backward compatibility
      try {
        await setDoc(doc(db, 'users', userId), {
          isActive: isOnline,
          lastUpdate: new Date(),
          presenceTimestamp: new Date().toISOString()
        }, { merge: true });
        console.log(`✅ Legacy activity status updated for ${userId}`);
      } catch (legacyError) {
        console.error('❌ Error updating legacy activity:', legacyError);
      }
    } catch (error) {
      console.error('❌ Error updating presence:', error);
      setConnectionStatus('offline');
    }
  }, [userId, getDeviceInfo]);

  // Set user online
  const setOnline = useCallback(() => {
    if (isPageVisible.current) {
      updatePresence(true);
    }
  }, [updatePresence]);

  // Set user offline
  const setOffline = useCallback(() => {
    updatePresence(false, true); // Force immediate update when going offline
  }, [updatePresence]);

  // Handle page visibility changes (mobile back/home/minimize/power button)
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = !document.hidden;
      isPageVisible.current = isVisible;
      
      console.log(`👁️ Page visibility changed: ${isVisible ? 'VISIBLE' : 'HIDDEN'}`);
      
      if (isVisible) {
        // Page became visible - user returned to app
        setOnline();
        startHeartbeat();
      } else {
        // Page became hidden - user left app (back/home/minimize/power)
        setOffline();
        stopHeartbeat();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [setOnline, setOffline]);

  // Handle window focus/blur events (additional layer for desktop)
  useEffect(() => {
    const handleFocus = () => {
      console.log('🔍 Window focused');
      if (isPageVisible.current) {
        setOnline();
        startHeartbeat();
      }
    };

    const handleBlur = () => {
      console.log('🔍 Window blurred');
      // Don't immediately set offline on blur, wait for visibility change
      // This prevents false offline status when user just clicks outside window
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [setOnline]);

  // Handle page unload (browser close, navigation away)
  useEffect(() => {
    const handleBeforeUnload = () => {
      console.log('🚪 Page unloading - setting offline');
      // Use sendBeacon for reliable offline status update during page unload
      if (navigator.sendBeacon && hasBeenOnline.current) {
        const presenceData = {
          isOnline: false,
          lastSeen: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
          deviceInfo: getDeviceInfo()
        };
        
        const blob = new Blob([JSON.stringify(presenceData)], { type: 'application/json' });
        navigator.sendBeacon(`/api/presence/${userId}`, blob);
      }
      
      // Fallback to regular update
      setOffline();
    };

    const handleUnload = () => {
      console.log('🚪 Page unloaded');
      setOffline();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('unload', handleUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('unload', handleUnload);
    };
  }, [setOffline, userId, getDeviceInfo]);

  // Heartbeat system to maintain online status
  const startHeartbeat = useCallback(() => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }

    // Send heartbeat every 30 seconds when page is visible
    heartbeatInterval.current = setInterval(() => {
      if (isPageVisible.current && !document.hidden) {
        updatePresence(true);
      }
    }, 30000);
  }, [updatePresence]);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
      heartbeatInterval.current = null;
    }
  }, []);

  // Handle network connectivity changes
  useEffect(() => {
    const handleOnline = () => {
      console.log('🌐 Network back online');
      if (isPageVisible.current) {
        setOnline();
        startHeartbeat();
      }
    };

    const handleOffline = () => {
      console.log('🌐 Network went offline');
      setConnectionStatus('offline');
      stopHeartbeat();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline, startHeartbeat, stopHeartbeat]);

  // Initialize presence tracking
  useEffect(() => {
    console.log(`🚀 Initializing advanced presence tracking for ${userId}`);
    
    // Set initial online status
    if (isPageVisible.current) {
      setOnline();
      startHeartbeat();
    }

    // Cleanup on unmount
    return () => {
      console.log(`🧹 Cleaning up presence tracking for ${userId}`);
      stopHeartbeat();
      setOffline();
    };
  }, [userId, setOnline, setOffline, startHeartbeat, stopHeartbeat]);

  // Listen to other user's presence
  useEffect(() => {
    console.log(`👂 Listening to ${otherUserId}'s presence`);
    
    const unsubscribe = onSnapshot(
      doc(lastSeenDb, 'presence', otherUserId),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as PresenceData;
          
          setIsOtherUserOnline(data.isOnline || false);
          
          // Format last seen only if user is offline
          if (!data.isOnline && data.lastSeen) {
            const formattedLastSeen = formatLastSeen(data.lastSeen);
            setOtherUserLastSeen(formattedLastSeen);
          } else {
            setOtherUserLastSeen('');
          }
          
          // Enhanced logging for notification debugging
          console.log(`👤 ${otherUserId} presence status:`, {
            isOnline: data.isOnline,
            lastSeen: data.lastSeen,
            deviceInfo: data.deviceInfo,
            timestamp: new Date().toLocaleTimeString()
          });
        } else {
          setIsOtherUserOnline(false);
          setOtherUserLastSeen('');
          console.log(`👤 ${otherUserId} presence: NO DATA (offline)`);
        }
      },
      (error) => {
        console.error('❌ Error listening to other user presence:', error);
        setIsOtherUserOnline(false);
        setOtherUserLastSeen('');
      }
    );

    return unsubscribe;
  }, [otherUserId]);

  // Activity tracking (mouse, keyboard, touch events)
  useEffect(() => {
    let activityTimeout: NodeJS.Timeout | null = null;

    const handleActivity = () => {
      // Clear existing timeout
      if (activityTimeout) {
        clearTimeout(activityTimeout);
      }

      // If page is visible and user is active, ensure online status
      if (isPageVisible.current && !document.hidden) {
        setOnline();
      }

      // Set timeout to detect inactivity (5 minutes)
      activityTimeout = setTimeout(() => {
        console.log('😴 User inactive for 5 minutes');
        if (isPageVisible.current) {
          // User is still on page but inactive - keep online but update activity timestamp
          updatePresence(true);
        }
      }, 5 * 60 * 1000);
    };

    // Activity events (reduced set for better performance)
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    
    events.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Initial activity
    handleActivity();

    return () => {
      if (activityTimeout) {
        clearTimeout(activityTimeout);
      }
      events.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
    };
  }, [setOnline, updatePresence]);

  return {
    isOtherUserOnline,
    otherUserLastSeen,
    connectionStatus,
    setOnline,
    setOffline,
    forceUpdate: () => updatePresence(isPageVisible.current && !document.hidden, true)
  };
}

// Format last seen timestamp
function formatLastSeen(lastSeenTimestamp: any): string {
  if (!lastSeenTimestamp) return '';

  try {
    // Handle both Firestore timestamp and ISO string
    const lastSeenDate = lastSeenTimestamp.toDate ? 
      lastSeenTimestamp.toDate() : 
      new Date(lastSeenTimestamp);

    // Work with local timezone for accurate "today" detection
    const now = new Date();

    // Get start of today in local timezone
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Check if last seen was today (after midnight)
    if (lastSeenDate >= todayStart) {
      // Show only time for today
      return lastSeenDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } else {
      // Show date + time for previous days
      const day = lastSeenDate.getDate();
      const month = lastSeenDate.toLocaleDateString('en-US', { 
        month: 'short'
      });
      const time = lastSeenDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });

      return `${day} ${month} ${time}`;
    }
  } catch (error) {
    console.error('Error formatting last seen:', error);
    return '';
  }
}