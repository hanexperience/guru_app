"use client";

import React, { useState, useEffect} from 'react';

import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import { Loader2, Send, CheckCircle } from 'lucide-react';

export default function ApplicationForm({ session }) {
    const [email, setEmail] = useState('');
    const [bio, setBio] = useState('');
    const [socials, setSocials] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    
    useEffect(() => {
        if (session?.user?.email) {
            setEmail(session.user.email);
        }
    }, [session]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!bio || !email) {
            return toast.error("Please fill out your email and culinary story.");
        }
        setIsLoading(true);
        try {
            const { error } = await supabase.functions.invoke('apply-to-be-creator', {
                body: { email, bio, socialLink: socials },
            });
            if (error) throw error;
            toast.success("Application submitted successfully!");
            setIsSubmitted(true);
        } catch (error) {
            toast.error(error.message || "Something went wrong.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isSubmitted) {
        return (
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               className="bg-white p-10 rounded-2xl shadow-lg text-center border"
             >
                <CheckCircle className="text-white bg-green-500 rounded-full p-2 h-16 w-16 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Application Received! 🎉</h2>
                <p className="text-gray-600">
                    Thank you for applying. Our team will review your application and get back to you within 48 hours.
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-2xl shadow-lg border"
        >
            <div className="text-center mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Join Our Creator Program</h2>
                <p className="text-gray-600">Transform your passion into a business.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                 <div>
                    <label className="text-sm font-bold text-gray-700">Email Address</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full mt-1 p-3 border border-gray-300 rounded-lg focus:border-emerald-500 focus:ring-emerald-500/50 disabled:bg-gray-100"
                        placeholder="your.email@example.com"
                        required
                        disabled={!!session?.user?.email}
                    />
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-700">Tell Us Your Culinary Story</label>
                    <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full mt-1 p-3 border border-gray-300 rounded-lg min-h-[120px]"
                        placeholder="Share your cooking journey, signature style, and what makes your recipes special."
                        required
                    />
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-700">Social Media or Portfolio (Optional)</label>
                    <input
                        type="text"
                        value={socials}
                        onChange={(e) => setSocials(e.target.value)}
                        className="w-full mt-1 p-3 border border-gray-300 rounded-lg"
                        placeholder="Instagram, TikTok, YouTube, or your website"
                    />
                </div>
                <div className="pt-2">
                    <button 
                        type="submit" 
                        disabled={isLoading} 
                        className="w-full px-6 py-3 rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                        {isLoading ? 'Submitting...' : 'Submit Application'}
                    </button>
                </div>
            </form>
        </motion.div>
    );
}