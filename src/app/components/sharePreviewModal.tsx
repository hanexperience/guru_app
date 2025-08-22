// src/app/components/SharePreviewModal.tsx

import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { toPng } from 'html-to-image';
import { X, Share2 } from 'lucide-react';
import ShareableMealCard from './ShareableMealCard'; // Your existing component

interface Meal {
  name: string;
  ingredients: { name: string }[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  meal: Meal | null;
}

const SharePreviewModal: React.FC<Props> = ({ isOpen, onClose, meal }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleShare = async () => {
    if (!cardRef.current || !meal) return;

    const toastId = toast.loading("Creating share image...");
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2 });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `${meal.name}.png`, { type: blob.type });

      if (navigator.share) {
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
      toast.error("Could not create share image.", { id: toastId });
      console.error(error);
    } finally {
      onClose(); // Close the modal after sharing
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
        className="relative bg-gray-800 p-6 rounded-3xl shadow-2xl flex flex-col items-center gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
        >
          <X size={20} className="text-gray-700" />
        </button>

        {/* The visible share card */}
        <ShareableMealCard ref={cardRef} meal={meal} />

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