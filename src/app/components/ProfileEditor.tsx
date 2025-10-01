// /app/components/ProfileEditor.tsx

"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { Loader2, UploadCloud, Save, Instagram, Youtube, Globe } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { motion } from "framer-motion";

export default function ProfileEditor() {
    const { session, userId } = useSupabaseSession();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    
    // Form State
    const [bio, setBio] = useState('');
    const [nickname, setNickname] = useState(''); // ADD THIS LINE

    const [socials, setSocials] = useState({ instagram: '', youtube: '', website: '' });
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchProfile = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        const { data, error } = await supabase
            .from('users')
            .select('bio, social_links, avatar_url, user_nickname')
            .eq('user_id', userId)
            .single();

        if (error) {
            toast.error("Could not load your profile data.");
        } else if (data) {
            setBio(data.bio || '');
            setNickname(data.user_nickname || '');
            setSocials(data.social_links || { instagram: '', youtube: '', website: '' });
            setAvatarUrl(data.avatar_url);
        }
        setIsLoading(false);
    }, [userId]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];
            setAvatarFile(file);
            setAvatarUrl(URL.createObjectURL(file));
        }
    };

    const handleSaveProfile = async () => {
        if (!userId) return;
        setIsSaving(true);
        let finalAvatarUrl = avatarUrl;

        try {
            // 1. Upload new avatar if one was selected
            if (avatarFile) {
                const fileName = `${userId}/profile.png`;
                const { error: uploadError } = await supabase.storage
                    .from('avatars')
                    .upload(fileName, avatarFile, { upsert: true }); // Use upsert to overwrite

                if (uploadError) throw uploadError;

                // Get the public URL with a timestamp to bust cache
                const { data } = supabase.storage.from('avatars').getPublicUrl(fileName, {
                  transform: {
                    // Bust the cache with the current timestamp
                    // @ts-ignore
                    cacheControl: `t=${Date.now()}`
                  }
                });
                finalAvatarUrl = data.publicUrl;
            }

            // 2. Update the user's profile
            const { error: updateError } = await supabase
                .from('users')
                .update({
                    user_nickname: nickname,
                    bio: bio,
                    social_links: socials,
                    avatar_url: finalAvatarUrl
                })
                .eq('user_id', userId);
            
            if (updateError) throw updateError;
            
            toast.success("Profile updated successfully!");

        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;
    }

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl shadow-lg border mt-8">
            <h2 className="text-xl font-bold text-gray-800 mb-6">Edit Your Creator Profile</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Avatar */}
                <div className="md:col-span-1 flex flex-col items-center">
                    <img src={avatarUrl || `https://placehold.co/128x128/e2e8f0/64748b?text=Avatar`} alt="Your Avatar" className="w-32 h-32 rounded-full object-cover mb-4" />
                    <button onClick={() => fileInputRef.current?.click()} className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">Change Picture</button>
                    <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg" className="hidden" />
                </div>
                {/* Bio & Socials */}
                <div className="md:col-span-2 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Display Name</label>
                        <input 
                            type="text" 
                            value={nickname} 
                            onChange={e => setNickname(e.target.value)}
                            className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                            placeholder="Your creator name" 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Your Bio</label>
                        <textarea value={bio} onChange={e => setBio(e.target.value)} rows={4}
                            className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                            placeholder="Tell your followers about your cooking style..." />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Social Links</label>
                        <div className="space-y-2">
                            <div className="relative"><Instagram size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Instagram username" value={socials.instagram} onChange={e => setSocials({...socials, instagram: e.target.value})} className="w-full pl-9 p-2 border rounded-md" /></div>
                            <div className="relative"><Youtube size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type="text" placeholder="YouTube channel handle (e.g., @YourChannel)" value={socials.youtube} onChange={e => setSocials({...socials, youtube: e.target.value})} className="w-full pl-9 p-2 border rounded-md" /></div>
                            <div className="relative"><Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Personal website URL" value={socials.website} onChange={e => setSocials({...socials, website: e.target.value})} className="w-full pl-9 p-2 border rounded-md" /></div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="mt-6 pt-6 border-t flex justify-end">
                <button onClick={handleSaveProfile} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg flex items-center gap-2 disabled:opacity-50">
                    {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={16} />}
                    {isSaving ? 'Saving...' : 'Save Profile'}
                </button>
            </div>
        </motion.div>
    );
}