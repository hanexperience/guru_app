import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Camera} from 'lucide-react';
import toast from 'react-hot-toast';
import CustomLoader from '../components/CustomLoader';

interface AvatarUploaderProps {
  userId: string;
  currentAvatarUrl: string;
  onUploadSuccess: (newUrl: string) => void;
}

export default function AvatarUploader({ userId, currentAvatarUrl, onUploadSuccess }: AvatarUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
    const [formData, setFormData] = useState({
    user_nickname: "",
    avatar_url: "", // Add avatar_url to your form data state
    location: "",
    // ... rest of the form data
  });

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) {
      return;
    }
    const file = event.target.files[0];
    const fileExt = file.name.split('.').pop();
    const filePath = `${userId}/profile.${fileExt}`; // e.g., 'user-uuid/profile.png'

    setIsUploading(true);
    const toastId = toast.loading('Uploading photo...');

    try {
      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get the public URL
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const newAvatarUrl = `${data.publicUrl}?t=${new Date().getTime()}`; // Add timestamp to bust cache

      // Update the user's profile in the 'users' table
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

  return (
    <div className="relative w-24 h-24 group">
      <img
        src={currentAvatarUrl || `https://placehold.co/96x96/cccccc/ffffff?text=${formData.user_nickname?.[0] || 'U'}`}
        alt="Profile Avatar"
        className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-md"
      />
      <label
        htmlFor="avatar-upload"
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
        onChange={handleAvatarUpload}
        disabled={isUploading}
        className="hidden"
      />
    </div>
  );
}