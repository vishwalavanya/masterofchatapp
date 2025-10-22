import React, { useEffect, useState } from 'react';

interface MoodReactorProps {
  isActive: boolean;
  onComplete: () => void;
}

function MoodReactor({ isActive, onComplete }: MoodReactorProps) {
  const [phase, setPhase] = useState<'emojis' | 'text' | 'complete'>('emojis');
  const [emojiElements, setEmojiElements] = useState<Array<{ id: number; left: number; delay: number; emoji: string }>>([]);
  const [textElements, setTextElements] = useState<Array<{ id: number; left: number; delay: number }>>([]);

  useEffect(() => {
    if (!isActive) {
      console.log('❌ MoodReactor not active');
      return;
    }

    console.log('🎉 MoodReactor starting animation!');

    // Reset phase
    setPhase('emojis');

    // Generate emoji elements
    const emojis = [];
    for (let i = 0; i < 40; i++) {
      emojis.push({
        id: i,
        left: Math.random() * 100, // Random position across screen width
        delay: Math.random() * 4000, // Random delay up to 4 seconds
        emoji: Math.random() > 0.5 ? '🥳' : '🎉'
      });
    }
    setEmojiElements(emojis);
    console.log('✨ Generated emoji elements:', emojis.length);

    // Phase 1: Emoji animation (4 seconds)
    const emojiTimer = setTimeout(() => {
      console.log('🔄 Switching to text phase');
      setPhase('text');
      
      // Generate text elements for phase 2
      const texts = [];
      for (let i = 0; i < 12; i++) {
        texts.push({
          id: i,
          left: Math.random() * 80 + 10, // Random position between 10% and 90%
          delay: Math.random() * 6000 // Random delay up to 6 seconds
        });
      }
      setTextElements(texts);
      console.log('✨ Generated text elements:', texts.length);
    }, 4000);

    // Phase 2: Text animation (6 seconds after emoji phase)
    const textTimer = setTimeout(() => {
      console.log('✅ MoodReactor animation complete');
      setPhase('complete');
      onComplete();
    }, 10000);

    return () => {
      clearTimeout(emojiTimer);
      clearTimeout(textTimer);
    };
  }, [isActive, onComplete]);

  if (!isActive) return null;

  console.log('🎬 MoodReactor rendering, phase:', phase);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {/* Phase 1: Falling Emojis */}
      {phase === 'emojis' && emojiElements.map((emoji) => (
        <div
          key={`emoji-${emoji.id}`}
          className="absolute text-4xl animate-fall-emoji"
          style={{
            left: `${emoji.left}%`,
            top: '-60px',
            animationDelay: `${emoji.delay}ms`,
            animationDuration: '3s',
            animationFillMode: 'forwards'
          }}
        >
          {emoji.emoji}
        </div>
      ))}

      {/* Phase 2: Falling Romantic Text */}
      {phase === 'text' && textElements.map((text) => (
        <div
          key={`text-${text.id}`}
          className="absolute animate-fall-text"
          style={{
            left: `${text.left}%`,
            top: '-100px',
            animationDelay: `${text.delay}ms`,
            animationDuration: '4s',
            animationFillMode: 'forwards'
          }}
        >
          <div className="text-center px-4 py-3 bg-gradient-to-r from-pink-50 to-purple-50 rounded-full shadow-xl border-2 border-pink-300 backdrop-blur-sm">
            <p className="text-sm font-serif text-pink-800 font-semibold italic whitespace-nowrap drop-shadow-sm">
              Both hearts in sync, enjoy this moment ✨
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default MoodReactor;