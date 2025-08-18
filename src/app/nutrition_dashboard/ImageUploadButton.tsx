import React, { useRef } from 'react';
import { Camera, Loader } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';

interface ImageUploadButtonProps {
  mealId: string;
  onUploadSuccess: (newImageUrl: string) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export default function ImageUploadButton({ mealId, onUploadSuccess, isLoading, setIsLoading }: ImageUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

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
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('meal-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('meal-images')
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData.publicUrl;

      // Now, update the meal record in the 'meals' table
      const { error: updateError } = await supabase
        .from('meals')
        .update({ image: publicUrl })
        .eq('id', mealId);

      if (updateError) throw updateError;
      
      onUploadSuccess(publicUrl);
      toast.success('Image uploaded successfully!', { id: toastId });

    } catch (error: any) {
      console.error('Upload Error:', error);
      toast.error(`Upload failed: ${error.message}`, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      <motion.button
        onClick={handleButtonClick}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        disabled={isLoading}
        className="p-2.5 rounded-full text-white bg-blue-500 hover:bg-blue-600 transition-all shadow-md disabled:bg-gray-400 disabled:cursor-not-allowed"
        title="Upload a photo"
      >
        {isLoading ? <Loader size={18} className="animate-spin" /> : <Camera size={18} />}
      </motion.button>
    </motion.div>
  );
}