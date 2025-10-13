import React, { useRef } from 'react';
import { Camera } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import CustomLoader from '../components/CustomLoader';

interface ImageUploadButtonProps {
  mealId: string;
  onUploadSuccess: (newImageUrl: string) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  variant?: 'card' | 'modal'; // New optional prop
}

export default function ImageUploadButton({ mealId, onUploadSuccess, isLoading, setIsLoading, variant = 'card' }: ImageUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

const handleButtonClick = () => {
  fileInputRef.current?.click();
};

const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // --- Keep all your validation logic ---
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toast.error('File size must be less than 2MB.');
      return;
    }
    
    setIsLoading(true);
    const toastId = toast.loading('Uploading image...');
    const filePath = `meal_photos/${mealId}/${Date.now()}_${file.name}`;

    try {
      // 1. Upload the file to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('meal-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. Get the public URL
      const { data: publicUrlData } = supabase.storage
        .from('meal-images')
        .getPublicUrl(filePath);
        
      const publicUrl = publicUrlData.publicUrl;

      // 3. Pass the URL to the parent and show success. The parent will handle the DB update.
      onUploadSuccess(publicUrl);
      toast.success('Image uploaded successfully!', { id: toastId });

    } catch (error: any) {
      console.error('Upload Error:', error);
      toast.error(`Upload failed: ${error.message}`, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };
  // Define styles based on the variant prop
  const buttonStyles = {
    card: {
      buttonClasses: 'p-2.5 rounded-full bg-transparent hover:bg-gray-100 transition-all shadow-md',
      iconClasses: 'text-white size-18',
    },
    modal: {
      buttonClasses: 'w-16 h-16 rounded-full bg-transparent hover:bg-gray-100 text-black shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center transition-all',
      iconClasses: 'text-gray-700 size-36',
    },
  };
  
  const currentStyles = buttonStyles[variant];

  return (
    <motion.div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        onClick={(e) => e.stopPropagation()} // <-- ADD THIS LINE
        accept="image/*"
        className="hidden"
      />
      <motion.button
          onClick={(e) => {
          e.stopPropagation();
          handleButtonClick();
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        disabled={isLoading}
        className={currentStyles.buttonClasses}
        title="Upload a photo"
      >
        {isLoading ? (
          <CustomLoader className="mr-3" size={48} speed="fast" />
        ) : (
          <Camera size={variant === 'modal' ? 36 : 18} className={currentStyles.iconClasses} />
        )}
      </motion.button>
    </motion.div>
  );
}