import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';

export default function BecomeACreatorModal({ isOpen, onClose }) {
    const [bio, setBio] = useState('');
    const [socials, setSocials] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!bio) {
            return toast.error("Please tell us a bit about yourself.");
        }
        setIsLoading(true);

        try {
            // This invokes a Supabase Edge Function we will create next
            const { error } = await supabase.functions.invoke('apply-to-be-creator', {
                body: { bio, socialLink: socials },
            });

            if (error) throw error;

            toast.success("Application submitted! We'll review it soon.");
            onClose();
        } catch (error) {
            toast.error(error.message || "Something went wrong.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div /* ... modal backdrop styles ... */ >
                    <motion.div /* ... modal container styles ... */ >
                        <div className="p-6 border-b flex justify-between items-center">
                            <h2 className="text-2xl font-bold text-gray-800">Become a Creator</h2>
                            <button onClick={onClose}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div>
                                <label className="text-sm font-semibold text-gray-600">Your Bio</label>
                                <textarea
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    className="mt-1 w-full p-3 border border-gray-300 rounded-lg min-h-[120px]"
                                    placeholder="Tell us about your cooking style, background, or what you plan to share..."
                                />
                            </div>
                             <div>
                                <label className="text-sm font-semibold text-gray-600">Link to Socials or Portfolio</label>
                                <input
                                    type="text"
                                    value={socials}
                                    onChange={(e) => setSocials(e.target.value)}
                                    className="mt-1 w-full p-3 border border-gray-300 rounded-lg"
                                    placeholder="e.g., https://instagram.com/your-profile"
                                />
                            </div>
                            <div className="p-6 border-t bg-gray-50 flex justify-end">
                                <button type="submit" disabled={isLoading} className="px-6 py-3 rounded-lg text-white bg-green-600 flex items-center gap-2">
                                    {isLoading ? <Loader2 className="animate-spin" /> : <Send size={16} />}
                                    Submit Application
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}