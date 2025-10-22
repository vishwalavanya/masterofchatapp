import React, { useState, useEffect } from 'react';
import { Heart, BookOpen } from 'lucide-react';
import Chat1 from './pages/Chat1';
import Chat2 from './pages/Chat2';
import Chat3 from './pages/Chat3'
import MemoryPage from './components/MemoryPage';
import { requestToken, onForegroundMessage } from './firebase';

type Page = 'login' | 'chat1' | 'chat2' | 'chat3' | 'memory'
type Nickname = 'Vishwa' | 'Ammu' | string;
import { resetCameraState } from './hooks/useCameraState';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login');
  const [nickname, setNickname] = useState<Nickname>('');
  const [inputNickname, setInputNickname] = useState('');

  useEffect(() => {
    const handleNotificationClick = () => {
      setCurrentPage('login');
      setNickname('');
      setInputNickname('');
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleNotificationClick);
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleNotificationClick);
      }
    };
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNickname = inputNickname.trim().toLowerCase();

    if (trimmedNickname === 'vishwa' || trimmedNickname === 'ammu') {
      setNickname(trimmedNickname === 'vishwa' ? 'Vishwa' : 'Ammu');
      setCurrentPage('chat2');
    } else {
      setNickname(inputNickname.trim());
      setCurrentPage('chat1');
    }
  };

  const handleLogout = () => {
    // Reset camera state when logging out
    if (nickname) {
      resetCameraState(nickname);
    }
    setCurrentPage('login');
    setNickname('');
    setInputNickname('');
  };

  const handleSwitchToAIChat = () => {
    setCurrentPage('chat1');
  };
  const handleSwitchToChat2 = () => {
    setCurrentPage('chat2');
  };
   const handleSwitchToChat3 = () => {
    setCurrentPage('chat3');
  };

  const handleOpenMemory = () => {
    setCurrentPage('memory');
  };

  // 🟦 Book Click Handlers
  const loginAsVishwa = () => {
    setNickname('Vishwa');
    setCurrentPage('chat2');
  };

  const loginAsAmmu = () => {
    setNickname('Ammu');
    setCurrentPage('chat2');
  };

  // Login Page
  if (currentPage === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-red-50 
                      flex items-center justify-center p-4 relative overflow-hidden">
        {/* Floating Icons */}
<div className="absolute inset-0 overflow-hidden pointer-events-none">
  {/* Doctor Emojis */}
  <div className="absolute top-10 left-4 text-blue-200 text-3xl md:text-4xl animate-pulse">🩺</div>
  <div className="absolute top-32 right-4 text-green-200 text-2xl md:text-3xl animate-bounce">👨‍⚕️</div>
  <div className="absolute bottom-32 left-8 text-purple-300 text-4xl md:text-5xl animate-pulse">🩺</div>
  <div className="absolute bottom-16 right-4 text-indigo-300 text-xl md:text-2xl animate-bounce">👩‍⚕️</div>
  <div className="hidden sm:block absolute top-1/2 left-1/4 text-teal-300 text-2xl md:text-3xl animate-pulse">🩺</div>
  <div className="hidden sm:block absolute top-60 right-10 text-pink-300 text-xl md:text-2xl animate-bounce">👨‍⚕️</div>
</div>


        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8 w-full max-w-md 
                        border border-pink-200 relative z-10">
          <div className="text-center mb-8">
            {/* 👇 Clickable Book Icons */}
            <div className="flex items-center justify-center gap-4 mb-4">
              <BookOpen
                onClick={loginAsAmmu}
                className="w-8 h-8 text-green-500 m-1 cursor-pointer hover:scale-110 transition-transform"
                title="Login as Ammu"
              />
              <BookOpen
                onClick={loginAsVishwa}
                className="w-8 h-8 text-blue-500 m-1 cursor-pointer hover:scale-110 transition-transform"
                title="Login as Vishwa"
              />
            </div>

            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-green-600 
                           bg-clip-text text-transparent mb-2">
              Doctors Study Portal
            </h1>
            <p className="text-gray-600">
              Your AI teacher is here to guide you on your journey to becoming a doctor
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Enter your name doctor
              </label>
              <input
                type="text"
                value={inputNickname}
                onChange={(e) => setInputNickname(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-blue-200 
                           focus:border-blue-400 focus:ring-2 focus:ring-blue-100 
                           outline-none transition-all"
                placeholder="Enter your name..."
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-500 to-green-500 
                         text-white py-3 rounded-2xl font-medium 
                         hover:from-blue-600 hover:to-green-600 
                         transform hover:scale-105 transition-all duration-200 
                         shadow-lg hover:shadow-xl"
            >
              Start Study Session 📚
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Chat Pages
  if (currentPage === 'chat1') {
    return <Chat1 nickname={nickname} onLogout={handleLogout} />;
  }

  if (currentPage === 'chat2') {
    return <Chat2
      nickname={nickname as 'Vishwa' | 'Ammu'}
      onLogout={handleLogout}
      onSwitchToAIChat={handleSwitchToAIChat}
      onSwitchToChat3={handleSwitchToChat3}
    />;
  }
  if (currentPage === 'chat3') {
    return <Chat3
      nickname={nickname as 'Vishwa' | 'Ammu'}
      onLogout={handleLogout}
      onSwitchToAIChat={handleSwitchToAIChat}
      onSwitchToChat2={handleSwitchToChat2}
      onOpenMemory={handleOpenMemory}
    />;
  }

  if (currentPage === 'memory') {
    return <MemoryPage
      nickname={nickname as 'Vishwa' | 'Ammu'}
      onClose={handleLogout}
      onNavigateToChat1={() => setCurrentPage('chat1')}
      onNavigateToChat2={() => setCurrentPage('chat2')}
      onNavigateToChat3={() => setCurrentPage('chat3')}
    />;
  }

  return null;
}

export default App;
