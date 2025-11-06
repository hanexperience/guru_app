// ImageUploadButton.tsx
"use client";

import React from 'react';
// 🎨 CHANGE: Import Capacitor and the Camera plugin
import { Capacitor } from '@capacitor/core';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera'; // Renamed to avoid name conflict
import { Camera } from 'lucide-react'; // Your icon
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
  
  // 🎨 CHANGE: All the file input logic has been removed.
  // We will now call the native plugin directly.

  const handleNativePhotoUpload = async (e: React.MouseEvent) => {
    e.stopPropagation();

    // 1. Check if the plugin is available (good practice)
    if (!Capacitor.isPluginAvailable('Camera')) {
      toast.error('Camera not available on this device.');
      return;
    }
    
    // 2. Request permissions (this will use your Info.plist strings)
    try {
      // We request both, but the plugin is smart.
      // If the user selects "Take Photo", it only needs camera.
      // If they select "Choose", it only needs photos.
      const permissions = await CapCamera.requestPermissions();
      if (permissions.camera === 'denied' || permissions.photos === 'denied') {
        toast.error('Permissions are required to add a photo.');
        return;
      }
    } catch (error) {
      console.error("Error requesting permissions", error);
      toast.error('Error checking permissions.');
      return;
    }

    // 3. Get the photo (this opens the native UI)
    let image;
    try {
      image = await CapCamera.getPhoto({
        quality: 90,
        allowEditing: false, // You can set this to true if you want
        resultType: CameraResultType.Uri, // Gets a file URI, best for performance
        source: CameraSource.Prompt, // LETS THE USER CHOOSE "Take Photo" or "Choose from Library"
      });
    } catch (error: any) {
      // This catches if the user cancels the photo selection
      if (error.message && error.message.includes('User cancelled')) {
        console.log('User cancelled photo selection.');
        return; // Don't show an error
      }
      console.error('Error taking photo', error);
      toast.error('Error getting photo.');
      return;
    }

    if (!image || !image.webPath) {
      toast.error('Could not get photo.');
      return;
    }

    // 4. Start the upload process (same as your old logic, but with the new image)
    setIsLoading(true);
    const toastId = toast.loading('Uploading image...');

    try {
      // 5. Convert the image URI to a file (Blob)
      const response = await fetch(image.webPath);
      const blob = await response.blob();

      const fileType = blob.type.split('/')[1] || 'jpeg';
      const fileName = `meal_${mealId}_${Date.now()}.${fileType}`;
      const filePath = `meal_photos/${mealId}/${fileName}`;

      // 6. Upload the file to Supabase (your existing logic)
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('meal-images')
        .upload(filePath, blob, {
          contentType: blob.type
        });

      if (uploadError) throw uploadError;

      // 7. Get the public URL (your existing logic)
      const { data: publicUrlData } = supabase.storage
        .from('meal-images')
        .getPublicUrl(filePath);
        
      const publicUrl = publicUrlData.publicUrl;

      // 8. Success (your existing logic)
      onUploadSuccess(publicUrl);
      toast.success('Image uploaded successfully!', { id: toastId });

    } catch (error: any) {
      console.error('Upload Error:', error);
      toast.error(`Upload failed: ${error.message}`, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  // --- Your styling logic remains the same ---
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
      {/* 🎨 CHANGE: The hidden file input is GONE */}

      <motion.button
        // 🎨 CHANGE: Click handler is now the new native function
        onClick={handleNativePhotoUpload}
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