// ImageUploadButton.tsx
"use client";

import React, { useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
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
  variant?: 'card' | 'modal';
}

export default function ImageUploadButton({ mealId, onUploadSuccess, isLoading, setIsLoading, variant = 'card' }: ImageUploadButtonProps) {
  // Ref for the standard HTML file input (for Desktop/Web)
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- SHARED UPLOAD LOGIC ---
  const uploadToSupabase = async (blob: Blob, fileExt: string = 'jpeg') => {
    setIsLoading(true);
    const toastId = toast.loading('Uploading image...');

    try {
      const fileName = `meal_${mealId}_${Date.now()}.${fileExt}`;
      const filePath = `meal_photos/${mealId}/${fileName}`;

      // 1. Upload
      const { error: uploadError } = await supabase.storage
        .from('meal-images')
        .upload(filePath, blob, {
          contentType: blob.type,
          upsert: true
        });

      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const { data: publicUrlData } = supabase.storage
        .from('meal-images')
        .getPublicUrl(filePath);

      const publicUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`; // Cache bust

      onUploadSuccess(publicUrl);
      toast.success('Image uploaded successfully!', { id: toastId });

    } catch (error: any) {
      console.error('Upload Error:', error);
      toast.error(`Upload failed: ${error.message}`, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  // --- PATH A: NATIVE MOBILE (Capacitor) ---
  const handleNativePhotoUpload = async () => {
    try {
      // 1. Permissions (Native only)
      const permissions = await CapCamera.requestPermissions();
      if (permissions.camera === 'denied' || permissions.photos === 'denied') {
        toast.error('Permissions are required to add a photo.');
        return;
      }

      // 2. Get Photo
      const image = await CapCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Prompt,
      });

      if (!image.webPath) return;

      // 3. Convert WebPath to Blob
      const response = await fetch(image.webPath);
      const blob = await response.blob();
      const format = image.format;

      // 4. Upload
      await uploadToSupabase(blob, format);

    } catch (error: any) {
      // Ignore user cancellation
      if (!error.message?.includes('User cancelled')) {
        console.error('Native Camera Error:', error);
        toast.error('Could not access camera.');
      }
    }
  };

  // --- PATH B: STANDARD WEB (Desktop) ---
  const handleWebFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) return;
    
    const file = event.target.files[0];
    const fileExt = file.name.split('.').pop();
    
    await uploadToSupabase(file, fileExt);
    
    // Reset input so same file can be selected again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- MAIN CLICK HANDLER ---
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (Capacitor.isNativePlatform()) {
      // If iOS or Android App -> Use Native Plugin
      handleNativePhotoUpload();
    } else {
      // If Browser/Desktop -> Click the hidden input
      fileInputRef.current?.click();
    }
  };

  // --- STYLES ---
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
      {/* Hidden Web Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleWebFileChange} 
        accept="image/*" 
        className="hidden" 
        style={{ display: 'none' }}
      />

      <motion.button
        onClick={handleClick}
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