import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Camera, Image, Video, Paperclip } from 'lucide-react';
import { Button } from './ui/button';

interface InstagramPlusButtonProps {
  onImageSelect: (file: File) => void;
  onVideoSelect?: (file: File) => void;
  onFileSelect?: (file: File) => void;
  className?: string;
  theme?: 'chat2' | 'chat3';
}

function InstagramPlusButton({
  onImageSelect,
  onVideoSelect,
  onFileSelect,
  className = '',
  theme = 'chat2'
}: InstagramPlusButtonProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLongPress, setIsLongPress] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartTimeRef = useRef<number>(0);

  // Theme colors
  const getThemeColors = () => {
    if (theme === 'chat3') {
      return {
        mainButton: 'bg-[#4A90E2] hover:bg-[#3A7BC8]',
        optionButton: 'bg-white/90 hover:bg-white text-gray-700 border border-gray-200',
        backdrop: 'bg-black/20'
      };
    }
    return {
      mainButton: 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600',
      optionButton: 'bg-white/90 hover:bg-white text-gray-700 border border-gray-200',
      backdrop: 'bg-black/20'
    };
  };

  const colors = getThemeColors();

  // Handle quick tap
  const handleQuickTap = () => {
    if (!isLongPress && !isExpanded) {
      galleryInputRef.current?.click();
    }
  };

  // Handle long press start
  const handlePressStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    touchStartTimeRef.current = Date.now();
    setIsLongPress(false);

    longPressTimerRef.current = setTimeout(() => {
      setIsLongPress(true);
      setIsExpanded(true);
      if ('vibrate' in navigator) navigator.vibrate(50);
    }, 300);
  };

  // Handle press end
  const handlePressEnd = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pressDuration = Date.now() - touchStartTimeRef.current;

    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    if (pressDuration < 300 && !isExpanded && !isLongPress) {
      handleQuickTap();
    }

    setIsLongPress(false);
  };

  const handleBackdropClick = () => setIsExpanded(false);

  // Option click handlers
  const handleCameraClick = () => {
    cameraInputRef.current?.click();
    setIsExpanded(false);
  };
  const handleGalleryClick = () => {
    galleryInputRef.current?.click();
    setIsExpanded(false);
  };
  const handleVideoClick = () => {
    videoInputRef.current?.click();
    setIsExpanded(false);
  };
  const handleFileClick = () => {
    fileInputRef.current?.click();
    setIsExpanded(false);
  };

  // File select handler
  const handleFileSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'image' | 'video' | 'file'
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (type === 'image') onImageSelect(file);
      else if (type === 'video') onVideoSelect?.(file);
      else onFileSelect?.(file);
    }
    e.target.value = ''; // reset
  };

  // Animations
  const mainButtonVariants = {
    normal: { scale: 1, rotate: 0, transition: { duration: 0.2 } },
    expanded: { scale: 1.1, rotate: 45, transition: { duration: 0.3 } },
  };

  const optionsContainerVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.3, staggerChildren: 0.1 } },
  };

  const optionVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.8 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.2 } },
  };

  return (
    <div className={`relative ${className}`}>
      {/* Backdrop */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-0 ${colors.backdrop}`}
            style={{ zIndex: 40 }}
            onClick={handleBackdropClick}
          />
        )}
      </AnimatePresence>

      {/* Option Buttons */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            variants={optionsContainerVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            // 👇 changed flex-col-reverse → flex-col for correct order
            className="absolute bottom-16 left-0 flex flex-col gap-3 items-center"
            style={{ zIndex: 60 }}
          >
            {/* Camera (Bottom) */}
            <motion.div variants={optionVariants}>
              <Button
                onClick={handleCameraClick}
                size="icon"
                className={`${colors.optionButton} shadow-lg rounded-full w-12 h-12`}
                title="Take Photo"
              >
                <Camera className="w-5 h-5" />
              </Button>
            </motion.div>

            {/* Gallery */}
            <motion.div variants={optionVariants}>
              <Button
                onClick={handleGalleryClick}
                size="icon"
                className={`${colors.optionButton} shadow-lg rounded-full w-12 h-12`}
                title="Choose Image"
              >
                <Image className="w-5 h-5" />
              </Button>
            </motion.div>

            {/* Video */}
            <motion.div variants={optionVariants}>
              <Button
                onClick={handleVideoClick}
                size="icon"
                className={`${colors.optionButton} shadow-lg rounded-full w-12 h-12`}
                title="Upload Video"
              >
                <Video className="w-5 h-5" />
              </Button>
            </motion.div>

            {/* Chain (Top) */}
            <motion.div variants={optionVariants}>
              <Button
                onClick={handleFileClick}
                size="icon"
                className={`${colors.optionButton} shadow-lg rounded-full w-12 h-12`}
                title="Attach File"
              >
                <Paperclip className="w-5 h-5" />
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Plus Button */}
      <motion.button
        variants={mainButtonVariants}
        animate={isExpanded ? 'expanded' : 'normal'}
        onMouseDown={handlePressStart}
        onMouseUp={handlePressEnd}
        onMouseLeave={handlePressEnd}
        onTouchStart={handlePressStart}
        onTouchEnd={handlePressEnd}
        className={`${colors.mainButton} text-white p-3 rounded-full shadow-lg transition-all duration-200 relative`}
        style={{ zIndex: 70 }}
        title={isExpanded ? 'Close' : 'Add Media'}
      >
        <motion.div animate={{ rotate: isExpanded ? 45 : 0 }} transition={{ duration: 0.3 }}>
          {isExpanded ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </motion.div>
      </motion.button>

      {/* Hidden Inputs */}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment"
        onChange={(e) => handleFileSelect(e, 'image')} className="hidden" />
      <input ref={galleryInputRef} type="file" accept="image/*"
        onChange={(e) => handleFileSelect(e, 'image')} className="hidden" />
      <input ref={videoInputRef} type="file" accept="video/*"
        onChange={(e) => handleFileSelect(e, 'video')} className="hidden" />
      <input ref={fileInputRef} type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt"
        onChange={(e) => handleFileSelect(e, 'file')} className="hidden" />
    </div>
  );
}

export default InstagramPlusButton;
