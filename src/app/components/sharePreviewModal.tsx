// src/app/components/SharePreviewModal.tsx

// FIX 1: Import the necessary React hooks
import React, { useRef, useState, useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { toPng } from 'html-to-image';
import { X, Share2 } from 'lucide-react';
import ShareableMealCard from './ShareableMealCard';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

interface Meal {
  name: string;
  image?: string;
  ingredients: { name: string }[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  meal: Meal | null;
}

const SharePreviewModal: React.FC<Props> = ({ isOpen, onClose, meal }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  // FIX 2: Add a ref for the container and state for the scale
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // FIX 3: Add an effect to calculate the scale when the modal opens
  useLayoutEffect(() => {
    if (isOpen && containerRef.current) {
      const containerWidth = containerRef.current.offsetWidth;
      const cardWidth = 512; // The fixed width of the card

      if (containerWidth < cardWidth) {
        // If the container is smaller than the card, calculate the scale factor
        setScale(containerWidth / cardWidth);
      } else {
        // Otherwise, display it at full size
        setScale(1);
      }
    }
  }, [isOpen]);


  const handleShare = async () => {
    if (!cardRef.current || !meal) return;

    const toastId = toast.loading("Creating share image...");
    let errorOccurred: Error | null = null;

    try {
      // The `toPng` function will capture the element at its true 512px size, ignoring the CSS scale
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2 });

      if (Capacitor.isNativePlatform()) {
        const result = await Filesystem.writeFile({
          path: `share-${Date.now()}.png`,
          data: dataUrl,
          directory: Directory.Cache,
        });

        await Share.share({
          title: meal.name,
          text: `Check out this recipe for ${meal.name}!`,
          files: [result.uri],
          dialogTitle: 'Share Recipe',
        });
        
        toast.success("Shared!", { id: toastId });

      } else if (navigator.share) {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `${meal.name}.png`, { type: blob.type });

        await navigator.share({
          title: meal.name,
          text: `Check out this recipe for ${meal.name}!`,
          files: [file],
        });
        toast.success("Ready to share!", { id: toastId });
      } else {
        toast.error("Sharing is not supported on this browser.", { id: toastId });
      }
    } catch (error) {
      errorOccurred = error as Error;
      const errorMessage = errorOccurred.message;
      if (errorMessage !== 'Share canceled' && !errorMessage.includes('AbortError')) {
        toast.error("Could not share image.", { id: toastId });
        console.error(error);
      } else {
        toast.dismiss(toastId);
      }
    } finally {
      if (errorOccurred) {
        const errorMessage = errorOccurred.message;
        if (errorMessage !== 'Share canceled' && !errorMessage.includes('AbortError')) {
          onClose();
        }
      } else {
        onClose();
      }
    }
  };

  if (!isOpen || !meal) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        // FIX 4: The container now uses the ref and has a max-width
        ref={containerRef}
        className="relative bg-gray-800 p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-6 w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
        >
          <X size={20} className="text-gray-700" />
        </button>

        {/* FIX 5: The card is wrapped and scaled dynamically */}
        <div 
          className="flex items-center justify-center" 
          style={{ height: 512 * scale }} // Adjust container height to match scaled card
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
            <ShareableMealCard ref={cardRef} meal={meal} />
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleShare}
          className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl shadow-lg flex items-center justify-center gap-2"
        >
          <Share2 size={18} />
          Share Now
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

export default SharePreviewModal;