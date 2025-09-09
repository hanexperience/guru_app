"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { Loader2, CheckCircle, ArrowRight, Send } from 'lucide-react';

interface CreatorProfile {
  payout_account_id: string | null;
}

// This component is for the application form (no changes needed here)
const ApplicationForm = () => {
    const [bio, setBio] = useState('');
    const [socials, setSocials] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!bio) {
            return toast.error("Please tell us a bit about yourself.");
        }
        setIsLoading(true);
        try {
            const { error } = await supabase.functions.invoke('apply-to-be-creator', {
                body: { bio, socialLink: socials },
            });
            if (error) throw error;
            toast.success("Application submitted!");
            setIsSubmitted(true);
        } catch (error) {
            toast.error(error.message || "Something went wrong.");
        } finally {
            setIsLoading(false);
        }
    };
    
    if (isSubmitted) {
        return (
             <div className="bg-white p-8 rounded-lg shadow-md text-center">
                <CheckCircle className="mx-auto text-green-500 h-12 w-12 mb-4" />
                <h2 className="text-xl font-semibold mb-2">Application Received</h2>
                <p className="text-gray-600">Thank you for applying. We will review it and get back to you soon.</p>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">Become a Creator</h2>
            <p className="text-gray-600">Apply to join our exclusive group of creators and start sharing your premium recipes.</p>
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
            <div className="pt-4 flex justify-end">
                <button type="submit" disabled={isLoading} className="px-6 py-3 rounded-lg text-white bg-green-600 flex items-center gap-2">
                    {isLoading ? <Loader2 className="animate-spin" /> : <Send size={16} />}
                    Submit Application
                </button>
            </div>
        </form>
    );
}

// This is the UI for verified creators, now with the working Stripe handler
const DashboardView = ({ creator }: { creator: CreatorProfile }) => {
    const [isConnecting, setIsConnecting] = useState(false);

    // **THIS FUNCTION IS NOW FULLY IMPLEMENTED**
    const handleConnectStripe = async () => {
        setIsConnecting(true);
        try {
            // Call the edge function to get a Stripe onboarding link
            const { data, error } = await supabase.functions.invoke('create-stripe-connect-link');
            if (error) throw error;

            // Redirect the user to the Stripe page
            if (data.url) {
                window.location.href = data.url;
            } else {
                 toast.error("Could not get Stripe URL. Please try again.");
            }
        } catch (error) {
            toast.error("Could not connect to Stripe. Please try again.");
            console.error("Stripe connect error:", error);
        } finally {
            setIsConnecting(false);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Payout Setup</h2>
            {creator.payout_account_id ? (
                <div className="flex items-center gap-3 text-green-600 bg-green-50 p-4 rounded-md">
                    <CheckCircle size={24} />
                    <div>
                        <h3 className="font-semibold">Payout Account Connected</h3>
                        <p className="text-sm">You are ready to receive payments.</p>
                    </div>
                </div>
            ) : (
                <div>
                    <p className="mb-4">To sell recipes, connect a payout account with Stripe.</p>
                    <button 
                        onClick={handleConnectStripe} 
                        disabled={isConnecting}
                        className="bg-blue-600 text-white font-semibold px-5 py-3 rounded-lg flex items-center gap-2 disabled:bg-gray-400"
                    >
                        {isConnecting ? <Loader2 className="animate-spin" /> : <ArrowRight size={16} />}
                        Connect with Stripe
                    </button>
                </div>
            )}
        </div>
    );
};

// Main page component that decides what to show
export default function CreatorDashboardPage() {
  const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkCreatorStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data } = await supabase
        .from('creators')
        .select('payout_account_id')
        .eq('user_id', user.id)
        .eq('is_verified', true)
        .single();

      if (data) {
        setCreatorProfile(data);
      }
      setIsLoading(false);
    };

    checkCreatorStatus();
  }, []);

  if (isLoading) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin" size={32} /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8">
      <h1 className="text-3xl font-bold mb-8">Creator Hub</h1>
      
      {creatorProfile ? (
        <DashboardView creator={creatorProfile} />
      ) : (
        <ApplicationForm />
      )}
    </div>
  );
}