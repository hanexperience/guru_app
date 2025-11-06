import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Camera, User } from 'lucide-react';
import toast from 'react-hot-toast';
import CustomLoader from '../components/CustomLoader';
// 🎨 CHANGE: Import Capacitor and the Camera plugin
import { Capacitor } from '@capacitor/core';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';

interface AvatarUploaderProps {
  userId: string;
  currentAvatarUrl: string;
  onUploadSuccess: (newUrl: string) => void;
}

export default function AvatarUploader({ userId, currentAvatarUrl, onUploadSuccess }: AvatarUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  // 🎨 CHANGE: Removed unused formData state
  // const [formData, setFormData] = useState({ ... });

  // --- REUSABLE UPLOAD LOGIC ---
  // This function takes a file/blob and handles the upload
  const uploadFile = async (file: File | Blob, toastId: string) => {
    try {
      const fileExt = file.type.split('/').pop() || 'jpeg'; // Use MIME type for extension
      const filePath = `${userId}/profile.${fileExt}`;

      // 1. Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { 
          upsert: true,
          contentType: file.type // Add content type for robustness
        });

      if (uploadError) throw uploadError;

      // 2. Get the public URL
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const newAvatarUrl = `${data.publicUrl}?t=${new Date().getTime()}`;

      // 3. Update the user's profile
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: newAvatarUrl })
        .eq('user_id', userId);

      if (updateError) throw updateError;
      
      onUploadSuccess(newAvatarUrl);
      toast.success('Profile picture updated!', { id: toastId });

    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast.error('Could not update profile picture.', { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };


  // --- WEB UPLOAD (FALLBACK) ---
  // This is your original function, triggered by the <input>
  const handleWebAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) {
      return;
    }
    const file = event.target.files[0];
    
    setIsUploading(true);
    const toastId = toast.loading('Uploading photo...');
    await uploadFile(file, toastId); // Use the reusable upload logic
  };

 // --- NATIVE UPLOAD (PRIMARY) ---
// This function uses the Capacitor Camera plugin
const handleNativeAvatarUpload = async (toastId: string) => {
  try {
    const image = await CapCamera.getPhoto({
      quality: 90,
      allowEditing: true, // Allow user to crop avatar
      resultType: CameraResultType.Uri,
      source: CameraSource.Prompt, // Asks user for "Take Photo" or "Photo Library"
    });

    // This handles a non-throwing cancellation (if getPhoto returns null or no webPath)
    if (!image || !image.webPath) {
      toast.dismiss(toastId);
      throw new Error("User cancelled photo selection."); // Stop execution
    }

    // Update toast to show that the file is actually uploading
    toast.loading('Uploading photo...', { id: toastId });

    // Convert the native file URI to a blob
    const response = await fetch(image.webPath);
    const blob = await response.blob();

    await uploadFile(blob, toastId); // Use the reusable upload logic

  } catch (error: any) {
    // This block now catches errors from getPhoto OR the "User cancelled" error
    // If the toast is still active (meaning uploadFile didn't handle it), dismiss it.
    if (toast.isActive(toastId)) {
        toast.dismiss(toastId);
    }
  }
};

  // --- CLICK HANDLER ---
  // This checks the platform and decides which function to run.
  const handleClick = (event: React.MouseEvent<HTMLLabelElement>) => {
    if (isUploading) return;
    
    if (Capacitor.isNativePlatform()) {
      // 🎨 CHANGE: On native, prevent the <input> and use the native API
      event.preventDefault(); 
      handleNativeAvatarUpload();
    }
    // On web, do nothing. The label's default behavior will
    // click the hidden <input> and trigger handleWebAvatarUpload.
  };

  return (
    <div className="relative w-24 h-24 group">
      <img
        src={currentAvatarUrl || `https://placehold.co/96x96/cccccc/ffffff?text=U`}
        alt="Profile Avatar"
        className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-md"
      />
      <label
        htmlFor="avatar-upload"
        // 🎨 CHANGE: Add the smart click handler
        onClick={handleClick}
        className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
      >
        {isUploading ? (
          <CustomLoader className="mr-3" size={48} speed="fast" />
        ) : (
          <Camera size={24} />
        )}
      </label>
      <input
        type="file"
        id="avatar-upload"
        accept="image/png, image/jpeg"
        // 🎨 CHANGE: Use the web-specific handler
        onChange={handleWebAvatarUpload}
        disabled={isUploading}
        className="hidden"
      />
    </div>
  );
}