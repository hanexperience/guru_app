// /app/creator/page.tsx

"use client";

import React, { useState, useEffect, useCallback, FormEvent, Suspense } from 'react';
import { useSupabase } from '@/app/supabase-provider'; 
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from "framer-motion";
import { AuthError, SupabaseClient, Session } from '@supabase/supabase-js';
import { useRouter, useSearchParams } from 'next/navigation'; 

import { Loader2, CheckCircle, ArrowRight, ChefHat, Plus, BookCopy, Book, Star, DollarSign, Pencil, Trash2, LogIn, Instagram, Rss, Settings2, User } from 'lucide-react';
import Link from 'next/link';

import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { Browser } from '@capacitor/browser'; 

// --- Imports from your "old" file ---
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import BulkRecipeUpload from '../components/BulkRecipeUpload';
import RecipeCard from '../components/RecipeCard';
import CommunityCookbookCard from '../components/CommunityCookbookCard';
import ProfileEditor from '../components/ProfileEditor'; 
import AnimatedLogo from '../components/AnimatedLogo';
import SharePreviewModal from '../components/sharePreviewModal';
// --- NEW --- Import the feed tab from your test file
import { CreatorFeedTab } from '../components/CreatorFeedTab'; // Make sure this path is correct

// --- Type for Social Logins ---
type Provider = 'google' | 'facebook' | 'apple';

interface CreatorProfile {
  id: string;
  user_id: string;
  payout_account_id: string | null;
  is_verified: boolean;
  application_status: 'pending_profile' | 'pending_approval' | 'verified' | 'rejected';
  public_name?: string;
  bio?: string;
  instagram_handle?: string;
  payouts_enabled?: boolean; 
  instagram_connected?: boolean;
  referral_code?: string | null;
}
interface CookbookType { id: string; name: string; is_published: boolean; created_at: string; recipe_count?: number; }
interface Meal { id: string; name: string; image?: string; }

// =========================================================================
// CREATOR AUTH COMPONENT (From our flow)
// =========================================================================
const CreatorAuth = ({ onAuthSuccess }: { onAuthSuccess: () => void }) => {
  const { supabase } = useSupabase(); // Use hook
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  
  const isMobileApp = useIsMobileApp();
  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'invalid_link') {
      setMessage("That verification link has expired or is invalid. Please log in.");
    }
  }, [searchParams]);

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);
    if (!supabase) return; // Guard clause

    try {
      if (isSignUp) {
        // --- SIGN UP LOGIC ---
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?source=creator`,
          },
        });
        if (signUpError) throw signUpError;
        
        if (signUpData.user) {
          await supabase.from('creators').insert({
            user_id: signUpData.user.id,
            application_status: 'pending_profile',
            is_verified: false,
            public_name: '',
            bio: '',
            instagram_handle: ''
          });
        }
        setMessage('Check your email for a confirmation link. After verifying, please log in.');

      } else {
        // --- LOG IN LOGIC ---
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;

        if (loginData.user) {
          const { data: creatorData, error: creatorError } = await supabase
            .from('creators')
            .select('user_id')
            .eq('user_id', loginData.user.id)
            .limit(1)
            .maybeSingle();

          if (creatorError) {
            console.error("Error checking creator on login:", creatorError);
          }

          if (!creatorData && !creatorError) {
             await supabase.from('creators').insert({
              user_id: loginData.user.id,
              application_status: 'pending_profile',
              is_verified: false,
              public_name: '',
              bio: '',
              instagram_handle: ''
            });
          }
          onAuthSuccess();
        }
      }
    } catch (err) {
      const authError = err as AuthError;
      console.error("Auth error:", err);
      setMessage(authError.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleSocialLogin = async (provider: Provider) => {
    setLoading(true);
    setMessage(null);
    if (!supabase) return; // Guard clause

    const redirectUrl = isMobileApp
        ? 'com.covered.app://auth/callback?source=creator' 
        : `${window.location.origin}/auth/callback?source=creator`; 

    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: redirectUrl,
                skipBrowserRedirect: isMobileApp,
            },
        });

        if (error) throw error;

        if (isMobileApp && data.url) {
            await Browser.open({ url: data.url, windowName: '_self' });
            setLoading(false); 
        
        } else if (!isMobileApp && data.url) {
            // Web redirect is handled by Supabase
        } else {
            throw new Error("Could not get OAuth URL");
        }

    } catch (err) {
        console.error("Social login error:", err);
        setMessage("Could not start social login. Please try again.");
        setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border w-full max-w-md"
    >
      <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
        {isSignUp ? 'Create Your Account' : 'Welcome Back'}
      </h2>
      
      <form onSubmit={handleAuth} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input id="email" type="email" required placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#10b981]" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input id="password" type="password" required minLength={6} placeholder="Your password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#10b981]" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        <button type="submit" disabled={loading} className="w-full py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium mt-2 disabled:opacity-50">
          {loading ? (isSignUp ? 'Creating...' : 'Logging in...') : (isSignUp ? 'Create Account' : 'Log In')}
        </button>
        {message && (
          <div className={`mt-4 p-4 rounded-lg text-center font-medium ${message.includes('Check') ? 'bg-blue-50 text-blue-800' : 'bg-red-100 text-red-800'}`}>
            <p>{message}</p>
          </div>
        )}
      </form>
      
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
        <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or</span></div>
      </div>

      <div className="space-y-3">
        <button type="button" onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">
            {/* Google SVG */}
            <div className="w-5 h-5">
              <svg viewBox="0 0 24 24" className="w-full h-full">
                  <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            </div>
            {isSignUp ? 'Sign up with Google' : 'Log in with Google'}
        </button>
        <button type="button" onClick={() => handleSocialLogin('apple')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-900 bg-black text-white rounded-lg hover:bg-gray-800 transition text-sm font-medium">
            {/* Apple SVG */}
            <div className="w-5 h-5">
              <svg viewBox="0 0 24 24" className="w-full h-full fill-white">
                <path d="M12.01 18.23c-.76 0-1.5-.2-2.19-.61-.68-.42-1.22-.98-1.59-1.66-.37-.69-.56-1.46-.56-2.31 0-.84.2-1.6.59-2.28.39-.68.93-1.22 1.6-1.61.69-.39 1.45-.59 2.28-.59.2 0 .4.01.6.04.18.02.36.05.52.1.17.05.32.11.47.19.14.08.28.17.42.28.12.1.24.21.36.33-.14.11-.28.23-.42.36-.14.13-.28.27-.42.42-.14.15-.28.3-.42.45-.14.15-.27.3-.4.43-.15.15-.28.29-.4.42-.13.13-.24.26-.35.39-.11.13-.2.26-.29.39-.09.13-.17.26-.23.38-.07.13-.12.26-.16.39-.04.13-.07.26-.09.39-.02.13-.03.26-.03.39 0 .15.02.3.05.45.03.15.08.3.14.45.06.15.14.3.23.44.09.14.2.28.32.41.12.13.26.25.42.36.16.11.33.21.52.29.19.08.39.15.61.19.22.04.45.07.69.07.76 0 1.5-.2 2.19-.61.68-.42 1.22-.98 1.59-1.66.37-.69.56-1.46.56-2.31 0-.04 0-.09-.01-.13-.01-.04-.01-.09-.02-.13-.01-.04-.02-.09-.04-.13-.02-.04-.04-.09-.06-.13-.18-1.2-.56-2.22-1.14-3.08-.58-.86-1.32-1.52-2.2-1.99-.44-.23-.9-.4-1.38-.51-.48-.11-.98-.16-1.48-.16-.92 0-1.78.16-2.58.48-.8.32-1.49.79-2.07 1.41-.58.62-1.03 1.36-1.33 2.21-.3.85-.45 1.77-.45 2.76 0 1.13.25 2.16.74 3.08.49.92 1.16 1.7 2 2.33.84.63 1.8 1.1 2.86 1.4.29.08.58.15.88.19.3.04.6.06.9.06.26 0 .52-.02.78-.05.26-.03.51-.08.75-.14.24-.06.48-.14.7-.22.23-.08.44-.18.65-.29.21-.11.4-.24.58-.38.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51.12-.18.22-.37.31-.57.09-.2.16-.4.21-.61.05-.21-.08-.42-.08-.63 0-.3-.04-.59-.11-.87-.07-.28-.18-.54-.31-.79-.13-.25-.29-.48-.48-.69-.19-.21-.4-.4-.64-.56-.24-.16-.49-.3-.76-.41-.27-.11-.55-.19-.84-.24-.29-.05-.58-.08-.88-.08-.26 0-.52.02-.78.05-.26.03-.51-.08-.75-.14-.24-.06-.48-.14-.7.22-.23-.08-.44.18-.65.29-.21-.11-.4-.24.58-.38-.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51-.12-.18-.22-.37-.31-.57-.09-.2-.16-.4-.21-.61-.05-.21-.08-.42-.08-.63 0-.32.05-.62.14-.91.09-.29.23-.56.4-.81.17-.25.38-.47.61-.67.23-.2.48-.38.75-.52.27-.14.56-.25.86-.33.3-.08.6-.14.92-.17.32-.03.63-.05.95-.05.78 0 1.5.19 2.16.56.66.37 1.2.9 1.62 1.57.42.67.63 1.45.63 2.34 0 .8-.19 1.54-.56 2.22-.37.68-.9 1.23-1.58 1.64-.68.41-1.44.61-2.28.61zM14.9 4.31c.02.09.04.18.04.28 0 .46-.16.88-.47 1.25-.31.37-.7.56-1.15.56-.09 0-.18-.01-.28-.04-.42-.11-.77-.32-1.05-.64-.28-.32-.42-.7-.42-1.15 0-.44.16-.84.48-1.21.32-.37.7-.56 1.15-.56.09 0 .18.01.28.04.1.02.19.05.28.09.1.04.18.08.26.14.08.06.15.12.21.19.06.07.11.14.16.22z"/>
              </svg>
          </div>
          {isSignUp ? 'Sign up with Apple' : 'Log in with Apple'}
        </button>
      </div>

      <div className="mt-6 text-center text-sm">
        <button onClick={() => { setIsSignUp(!isSignUp); setMessage(null); }} className="text-gray-600">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          <span className="text-[#10b981] font-medium hover:text-[#0e9c6f]">
            {isSignUp ? 'Log in' : 'Sign up'}
          </span>
        </button>
      </div>
    </motion.div>
  );
};


// =========================================================================
// CREATOR PROFILE SETUP COMPONENT (From our flow)
// =========================================================================
const CreatorProfileSetup = ({ profile, onProfileComplete }: { profile: CreatorProfile, onProfileComplete: () => void }) => {
  const { supabase } = useSupabase(); // Use hook
  const [publicName, setPublicName] = useState(profile.public_name || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [instagram, setInstagram] = useState(profile.instagram_handle || '');
  const [loading, setLoading] = useState(false);
  
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (!supabase) return; // Guard clause
    
    // 1. Define the payload for the 'creators' table
    const creatorPayload = {
      public_name: publicName,
      bio: bio,
      instagram_handle: instagram,
      application_status: 'pending_approval'
    };
    
    // 2. Define the payload for the 'users' table
    const userPayload = {
      user_nickname: publicName,
      bio: bio,
      social_links: { instagram: instagram || null } 
    };

    try {
      // 3. Create promises for both updates
      const updateCreatorPromise = supabase
        .from('creators')
        .update(creatorPayload)
        .eq('user_id', profile.user_id);
        

      const updateUserPromise = supabase
        .from('users')
        .update(userPayload)
        .eq('user_id', profile.user_id); 
        
      // 5. Run both updates concurrently
      const [creatorResult, userResult] = await Promise.all([
        updateCreatorPromise,
        updateUserPromise
      ]);

      // 6. Check for errors from either update
      if (creatorResult.error) throw creatorResult.error;
      if (userResult.error) throw userResult.error;

      // 7. If both succeed:
      toast.success("Profile submitted for review!");
      onProfileComplete();

    } catch (error: any) {
      console.error("Error submitting profile:", error);
      toast.error(`Error submitting profile: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border w-full max-w-2xl"
    >
      <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">Almost there!</h2>
      <p className="text-gray-600 mb-6">Tell us a bit about yourself. This info will be used for your public creator profile once you're approved.</p>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="publicName" className="block text-sm font-medium text-gray-700 mb-1">Public Name</label>
          <input id="publicName" type="text" required placeholder="e.g., Chef John" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#10b981]" value={publicName} onChange={e => setPublicName(e.target.value)} />
        </div>
         <div>
          <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">Your Bio</label>
          <textarea id="bio" rows={4} placeholder="A short bio about your cooking style..." className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#10b981]" value={bio} onChange={e => setBio(e.target.value)} />
        </div>
        <div>
          <label htmlFor="instagram" className="block text-sm font-medium text-gray-700 mb-1">Instagram Handle (Optional)</label>
          <div className="flex items-center">
            <span className="p-3 border border-r-0 border-gray-300 bg-gray-50 rounded-l-lg">@</span>
            <input id="instagram" type="text" placeholder="chefjohn" className="w-full p-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-[#10b981] focus:z-10" value={instagram} onChange={e => setInstagram(e.target.value)} />
          </div>
        </div>
        <button type="submit" disabled={loading} className="w-full py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition shadow-md font-medium mt-2 disabled:opacity-50">
          {loading ? 'Submitting...' : 'Submit for Review'}
        </button>
      </form>
    </motion.div>
  );
};
// =========================================================================
// PENDING APPROVAL COMPONENT (From our flow)
// =========================================================================
const PendingApproval = ({ supabase }: { supabase: SupabaseClient | null }) => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }} 
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border w-full max-w-2xl text-center"
  >
    <CheckCircle className="text-emerald-500 w-16 h-16 mx-auto mb-4" />
    <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">Application Submitted!</h2>
    <p className="text-gray-600 text-lg">
      Thanks for applying. Our team will review your profile and you'll get an email once it's approved.
    </p>
    
    <div className="mt-6 border-t pt-6 text-left">
      <h3 className="text-lg font-semibold text-gray-700 text-center">What's next?</h3>
      <p className="text-gray-600 mt-2 text-center">
        You can wait for your approval, or you can start exploring the app as a standard user right now.
        It takes less than a minute!
      </p>
      <Link href="/grocery-onboarding">
        <span className="mt-4 w-full block py-3 text-center bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition shadow-md font-medium cursor-pointer">
          Continue to App Onboarding
        </span>
      </Link>
      <button 
        onClick={async () => { if (supabase) await supabase.auth.signOut(); }}
        className="mt-2 w-full py-2 text-gray-600 font-medium hover:text-emerald-600 transition"
      >
        Or log out for now
      </button>
    </div>
  </motion.div>
);

// =========================================================================
// TAB CONTENT COMPONENTS
// =========================================================================


const MonetizationTab = ({ creator, checkUserAndCreatorStatus }: { 
    creator: CreatorProfile, 
    checkUserAndCreatorStatus: () => void // <-- 1. PASS DOWN THE REFRESH FUNCTION
}) => {
    const { supabase } = useSupabase(); // Use hook
    const [isConnecting, setIsConnecting] = useState(false);
    
    // --- 2. ADD A NEW LOADING STATE FOR THE CHECK ---
    const [isCheckingStatus, setIsCheckingStatus] = useState(false);
    
    const handleConnectStripe = async () => {
        setIsConnecting(true);
        if (!supabase) return; // Guard clause

        try {
            const { data, error } = await supabase.functions.invoke('create-stripe-connect-link');
            if (error) throw error;
            if (data.url) {
                window.location.href = data.url;
            } else {
                 toast.error("Could not get Stripe URL. Please try again.");
            }
        } catch (error) {
            toast.error("Could not connect to Stripe. Please try again.");
        } finally {
            setIsConnecting(false);
        }
    };

const handleCheckStatus = async () => {
        setIsCheckingStatus(true);
        if (!supabase) return;
        
        try {

            const { data, error } = await supabase.functions.invoke(
              'check-stripe-account-status'
            );
            
            if (error) throw error;
            
            if (data.status === 'enabled') {
                toast.success("Account verified! Payouts are now active.");
        
                checkUserAndCreatorStatus(); 
            } else {
                toast("Still pending...", { icon: "⏳" });
          
            }

        } catch (error: any) {
            toast.error(error.message || "Could not check status.");
        } finally {
            setIsCheckingStatus(false);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white p-6 rounded-2xl shadow-lg border"
        >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Payout Settings</h2>
            {creator.payouts_enabled ? (
                <div className="flex items-start gap-3 text-emerald-700 bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                    <CheckCircle size={24} className="text-emerald-500 flex-shrink-0 mt-1" />
                    <div>
                        <h3 className="font-bold">Payouts Active!</h3>
                        <p>Your Stripe account is connected and ready to receive payments.</p>
                    </div>
                </div>
                    ) : (
                // --- THIS IS THE "PENDING" STATE (Modified) ---
                <div className="space-y-3">
                    <p className="text-gray-600">
                        {creator.payout_account_id 
                            ? "Your Stripe account is almost ready. Complete the onboarding process to activate payouts."
                            : "Connect with Stripe to start earning from subscriptions and premium recipes."
                        }
                    </p>
                    <button 
                        onClick={handleConnectStripe} 
                        disabled={isConnecting}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {isConnecting ? <Loader2 className="animate-spin" /> : 
                          (creator.payout_account_id ? 'Continue Stripe Onboarding' : 'Connect with Stripe')
                        }
                    </button>
                    
                    {/* --- 4. ADD THE NEW BUTTON --- */}
                    {/* Only show this button if they are in the "stuck" state */}
                    {creator.payout_account_id && (
                        <button
                            onClick={handleCheckStatus}
                            disabled={isCheckingStatus}
                            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {isCheckingStatus ? <Loader2 className="animate-spin" /> : 
                              'Check Account Status'
                            }
                        </button>
                    )}
                    
                    <p className="text-xs text-gray-500 mt-2">
                        We use Stripe Connect for secure and reliable payment processing.
                    </p>
                </div>
            )}
        </motion.div>
    );
};
// --- ProfileTab (from page.tsx) ---
const ProfileTab = ({ creator }: { creator: CreatorProfile }) => {
    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex justify-end">

                <Link href={`/user?id=${creator.user_id}`} passHref>
                    <span className="bg-gray-200 text-gray-800 hover:bg-gray-300 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer">
                        View Public Profile
                    </span>
                </Link>
            </div>
            <ProfileEditor />
        </motion.div>
    );
};

// --- CookbooksTab (from page.tsx) ---
const CookbooksTab = () => {
    const { supabase } = useSupabase(); // Use hook
    const router = useRouter(); // Use hook
    const [cookbooks, setCookbooks] = useState<CookbookType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [newCookbookName, setNewCookbookName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    const fetchCookbooks = useCallback(async () => {
        setIsLoading(true);
        if (!supabase) return; // Guard clause

        const { data, error } = await supabase.rpc('get_my_created_cookbooks');
        if (error) { toast.error("Could not load your cookbooks."); } 
        else { setCookbooks(data || []); }
        setIsLoading(false);
    }, [supabase]);

    useEffect(() => { fetchCookbooks(); }, [fetchCookbooks]);

    const handleCreateCookbook = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCookbookName.trim() || !supabase) return;
        setIsSaving(true);

        const { data, error } = await supabase.functions.invoke('create-cookbook', {
            body: { newCookbookName },
        });

        if (error) {
            toast.error(error.message);
        } else {
            toast.success(`Cookbook "${data.cookbook.name}" created!`);
            fetchCookbooks();
            setIsModalOpen(false);
            setNewCookbookName('');
            router.push(`/creator/cookbooks/edit?id=${data.cookbook.id}`);
        }
        setIsSaving(false);
    };

    const handleSelectCookbook = (cookbook: CookbookType) => {
        router.push(`/creator/cookbooks/edit?id=${cookbook.id}`);
    };

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">My Cookbooks</h2>
                <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                    <Plus size={20} /> New Cookbook
                </button>
            </div>

            {isLoading ? <div className="flex justify-center"><Loader2 className="animate-spin" /></div> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {cookbooks.map(cb => (
                        <CommunityCookbookCard
                            key={cb.id}
                            cookbook={cb}
                            onSelect={handleSelectCookbook}
                            showEditButton={true}
                            isSaved={false} 
                            onSave={()=>{}} 
                            onUnsave={()=>{}}
                        />
                    ))}
                </div>
            )}

                <AnimatePresence>
                    {isModalOpen && (
                        <motion.div 
                            className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: 1 }} 
                            exit={{ opacity: 0 }} 
                            onClick={() => setIsModalOpen(false)}
                        >
                            <motion.div 
                                initial={{y: 50, opacity: 0}} 
                                animate={{y: 0, opacity: 1}} 
                                exit={{y: 50, opacity: 0}}
                                onClick={(e) => e.stopPropagation()} // Prevents click from closing modal
                                className="bg-white p-6 rounded-lg shadow-xl z-50 w-full max-w-md"
                            >
                                <h3 className="font-bold text-lg mb-2">Create New Cookbook</h3>
                                <form onSubmit={handleCreateCookbook} className="flex gap-2">
                                <input type="text" value={newCookbookName} onChange={(e) => setNewCookbookName(e.target.value)} placeholder="My Awesome Cookbook..." className="flex-grow rounded-md border-gray-300" />
                                <button type="submit" disabled={isSaving || !newCookbookName} className="bg-emerald-600 text-white py-2 px-4 rounded-lg font-semibold disabled:opacity-50">
                                    {isSaving ? <Loader2 className="animate-spin" /> : "Create"}
                                </button>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        );
    };

// --- RecipesTab (from page.tsx) ---
const RecipesTab = ({ session, refreshData }: { session: Session | null, refreshData: () => void }) => {
    const { supabase } = useSupabase(); // Use hook
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [recipes, setRecipes] = useState<Meal[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [mealToShare, setMealToShare] = useState<Meal | null>(null);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const router = useRouter();

    const fetchRecipes = useCallback(async () => {
            setIsLoading(true);
            if (!supabase) return; // Guard clause

            const { data, error } = await supabase.rpc('get_my_created_recipes');
            if (error) { toast.error("Could not load your recipes."); }
            else { setRecipes(data || []); }
            setIsLoading(false);
        }, [supabase]);
        useEffect(() => { fetchRecipes(); }, [fetchRecipes]);

    const handleShareMeal = (meal: Meal) => {
        setMealToShare(meal);
        setIsShareModalOpen(true);
    };

    const handleEditMeal = (meal: Meal) => {
        // This will redirect to a (future) edit page for your recipe
        router.push(`/creator/recipes/edit?id=${meal.id}`);
    };

    const handleDeleteMeal = async (mealId: string, mealName: string) => {
        if (!supabase) return;
        
        // Use window.confirm for a simple confirmation dialog
        if (confirm(`Are you sure you want to permanently delete "${mealName}"? This cannot be undone.`)) {
            const toastId = toast.loading(`Deleting ${mealName}...`);
            
            // Call the Edge Function to delete the recipe
            const { error } = await supabase.functions.invoke('delete-recipe', {
                body: { meal_id: mealId },
            });

            if (error) {
                toast.error(`Failed to delete: ${error.message}`, { id: toastId });
            } else {
                toast.success(`"${mealName}" was deleted.`, { id: toastId });
                // Optimistically remove the recipe from the state to update the UI
                setRecipes(prevRecipes => prevRecipes.filter(recipe => recipe.id !== mealId));
            }
        }
    };
return(
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">My Recipes</h2>
                <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                    <Plus size={20} /> Create Recipe
                </button>
            </div>
            
            {isLoading ? <div className="flex justify-center"><Loader2 className="animate-spin" /></div> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {recipes.map(meal => (
                        <RecipeCard 
                            key={meal.id} 
                            meal={meal}
                            // --- PASS NEW PROPS ---
                            isOwner={true}
                            onSelectMeal={handleEditMeal} // Main card click will also edit
                            onEditMeal={handleEditMeal}
                            onDeleteMeal={handleDeleteMeal}
                            onShareMeal={handleShareMeal}
                        />
                    ))}
                </div>
            )}
            
            {recipes.length === 0 && !isLoading && (
                <p className="text-gray-500 text-center py-8">You haven't created any recipes yet.</p>
            )}

            {/* --- ADD MODALS AT THE END --- */}
            <CreateRecipeModal 
              isOpen={isModalOpen} 
              onClose={() => setIsModalOpen(false)} 
              session={session} 
              onRecipeCreated={fetchRecipes} 
              isCreator={true}
            />
            
            <SharePreviewModal
                isOpen={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                meal={mealToShare}
            />
        </motion.div>
    );
};

const SyncTab = ({ creator, checkUserAndCreatorStatus }: { creator: CreatorProfile, checkUserAndCreatorStatus: () => void }) => {
    const [isConnecting, setIsConnecting] = useState(false); 
    const searchParams = useSearchParams(); // <--- NEEDED TO READ URL
    const router = useRouter();
    const { supabase } = useSupabase();

    // 1. CONFIGURATION
    // We use the Instagram App ID (from the Instagram Product in Meta Dashboard)
    const INSTAGRAM_APP_ID = process.env.NEXT_PUBLIC_INSTAGRAM_APP_ID || ''; 
    
    // 2. REDIRECT URI
    // Must match "Valid OAuth Redirect URIs" in the Instagram Settings exactly
    const REDIRECT_URI = typeof window !== 'undefined' ? `${window.location.origin}/creator/` : ''; 
    
    // 3. SCOPE
    // The specific scope for Instagram Login for Business (No FB Page needed)
    const scope = 'instagram_business_basic';

    // 4. AUTH URL
    const oauthUrl = `https://www.instagram.com/oauth/authorize?` +
                     `client_id=${INSTAGRAM_APP_ID}&` + 
                     `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
                     `scope=${scope}&` +
                     `response_type=code`;

    // 5. THE MISSING LISTENER (useEffect)
    // This watches the URL. When you come back with a "?code=...", this fires.
    useEffect(() => {
        const code = searchParams.get('code');
        
        // Only run if we have a code AND we aren't already connected
        if (code && !creator.instagram_connected) {
            handleExchangeCode(code);
        }
    }, [searchParams]); // Re-run when URL params change

    const handleExchangeCode = async (code: string) => {
        setIsConnecting(true);
        const toastId = toast.loading("Finalizing connection...");

        try {
            // Call the Edge Function to swap the code for a token
            const { data, error } = await supabase.functions.invoke('exchange-instagram-token', {
                body: { 
                    code, 
                    redirect_uri: REDIRECT_URI 
                }
            });

            if (error) throw error;

            toast.success("Instagram connected!", { id: toastId });
            
            // Clear the code from the URL so it doesn't try to run again
            router.replace('/creator?tab=sync');
            
            // Refresh the profile to update the UI (show green checkmark)
            checkUserAndCreatorStatus();

        } catch (error: any) {
            console.error("Exchange Error:", error);
            toast.error("Failed to connect. Please try again.", { id: toastId });
        } finally {
            setIsConnecting(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-800">Sync & Automation</h2>

            <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-3">
                    <Instagram size={24} className="text-pink-500"/> Instagram Connection
                </h3>
                
                {creator.instagram_connected ? (
                    <div className="flex items-start gap-3 text-emerald-700 bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                        <CheckCircle size={24} className="text-emerald-500 flex-shrink-0 mt-1" />
                        <div>
                            <h3 className="font-bold">Account Connected!</h3>
                            <p className="text-sm">Your Instagram feed is syncing.</p>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <p className="text-gray-600">
                            Connect your Instagram account to display your posts.
                        </p>
                        
                        {/* We use a standard <a> tag or Next/Link for external navigation */}
                        <Link 
                            href={oauthUrl} 
                            className="w-full bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2"
                        >
                            {isConnecting ? <Loader2 className="animate-spin" /> : 'Connect Instagram'}
                        </Link>

                        <p className="text-xs text-gray-500 text-center mt-2">
                                Connecting your Instagram ONLYallows us to sync your posts and display them on your creator profile. We do not post on your behalf.                        </p>
                    </div>
                )}
            </div>
            <MonetizationTab creator={creator} checkUserAndCreatorStatus={checkUserAndCreatorStatus} />
        </motion.div>
    );
};

function CreatorPageContent() {
    const { supabase } = useSupabase();
    const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [session, setSession] = useState<Session | null>(null);
    const [refreshFeedKey, setRefreshFeedKey] = useState(0);
    const router = useRouter();
    const searchParams = useSearchParams();

    const [activeTab, setActiveTab] = useState(() => {
        return searchParams.get('tab') || 'recipes';
    });

    const triggerFeedRefresh = () => {
    setRefreshFeedKey(prevKey => prevKey + 1);
};

    const checkUserAndCreatorStatus = useCallback(async () => {
        setIsLoading(true);
        if (!supabase) {
            setIsLoading(false);
            return;
        }

        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
        
        if (!currentSession) {
            setSession(null);
            setCreatorProfile(null);
            setIsLoading(false);
            return;
        }

        setSession(currentSession);
        
        const { data, error } = await supabase
            .from('creators')
            .select('*') 
            .eq('user_id', currentSession.user.id)
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("Error fetching creator profile:", error);
            toast.error("Could not load your creator profile.");
        } else if (data) {
            setCreatorProfile(data);
        } else {
            try {
                const { data: newProfile, error: insertError } = await supabase
                    .from('creators')
                    .insert({ 
                        user_id: currentSession.user.id, 
                        application_status: 'pending_profile',
                        is_verified: false,
                        public_name: '',
                        bio: '',
                        instagram_handle: ''
                    })
                    .select()
                    .single();
                
                if (insertError) {
                  console.error("Error during insert:", insertError);
                  throw insertError;
                }
                setCreatorProfile(newProfile);
            } catch (e) {
                console.error("Error creating creator profile:", e);
                toast.error("Could not initialize your creator profile.");
            }
        }
        
        setIsLoading(false);
    }, [supabase]);
    
    useEffect(() => { 
        checkUserAndCreatorStatus(); 
    }, [checkUserAndCreatorStatus]);
 
    const handleTabChange = (tabName: string) => {
      setActiveTab(tabName);
      // Use 'replace' so it doesn't flood the browser history
      router.replace(`/creator?tab=${tabName}`, { scroll: false });
    };

    const renderContent = () => {
        if (isLoading) {
            return (
              <div className="flex justify-center py-20">
                <Loader2 className="animate-spin text-emerald-500" size={32} />
              </div>
            );
        }

        if (!session) {
             return (
                <div className="flex flex-col items-center w-full">
                    <CreatorAuth onAuthSuccess={checkUserAndCreatorStatus} />
                </div>
            );
        }
        
        if (!creatorProfile) {
            return (
              <div className="flex justify-center py-20">
                <Loader2 className="animate-spin text-emerald-500" size={32} />
              </div>
            );
        }

switch(creatorProfile.application_status) {
            case 'pending_profile':
                return <CreatorProfileSetup profile={creatorProfile} onProfileComplete={checkUserAndCreatorStatus} />;
            case 'pending_approval':
                return <PendingApproval supabase={supabase} />;
            case 'verified':
                // This is the full tabbed UI
                return (
                    <div className="max-w-7xl mx-auto w-full">
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full mb-8">
                            <h1 className="text-4xl font-bold text-emerald-600">
                                Creator Hub
                            </h1>
                            <p className="text-lg text-gray-600 mt-2">
                                Manage your recipes, cookbooks, and earnings.
                            </p>
                            
                                {/* --- ADD THIS NEW SECTION HERE --- */}
                                    {creatorProfile.referral_code && (
                                    <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                                        <h4 className="text-sm font-semibold text-purple-700">
                                        Your Referral Code Link
                                        </h4>

                                        <div className="mt-1 p-2 bg-white rounded-md border border-purple-300 overflow-x-auto">
                                        <code className="text-sm font-medium text-purple-900 whitespace-nowrap">
                                            http://enjoycovered.com/auth/signup?ref=${creatorProfile.referral_code}
                                        </code>
                                        </div>

                                        <p className="mt-2 text-xs text-purple-600">
                                        Share this link! You'll receive **20% of their monthly subscription fee** for every user who signs up.
                                        </p>
                                    </div>
                                    )}
                            {/* --- END NEW SECTION --- */}
                        </motion.div>
                        
                        <div className="w-full mb-6">
                            <div className="grid grid-cols-3 gap-3 lg:flex lg:justify-around lg:gap-0 lg:border-b lg:border-gray-200 lg:-mb-px">
                                
                                {/* 1. My Recipes */}
                                <button 
                                    onClick={() => handleTabChange('recipes')} 
                                    className={`
                                      ${activeTab === 'recipes' ? 'bg-emerald-100 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-600'}
                                      flex flex-col items-center justify-center p-3 rounded-lg border 
                                      lg:border-b-2 lg:bg-transparent lg:rounded-none lg:p-0 lg:border-transparent lg:py-4 lg:px-1
                                      lg:${activeTab === 'recipes' ? 'border-emerald-500 text-emerald-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    <ChefHat size={20} className="lg:hidden" />
                                    <span className="text-sm font-medium mt-1 whitespace-nowrap">My Recipes</span>
                                </button>
                                
                                {/* 2. My Cookbooks */}
                                <button 
                                    onClick={() => handleTabChange('cookbooks')} 
                                    className={`
                                      ${activeTab === 'cookbooks' ? 'bg-emerald-100 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-600'}
                                      flex flex-col items-center justify-center p-3 rounded-lg border 
                                      lg:border-b-2 lg:bg-transparent lg:rounded-none lg:p-0 lg:border-transparent lg:py-4 lg:px-1
                                      lg:${activeTab === 'cookbooks' ? 'border-emerald-500 text-emerald-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    <Book size={20} className="lg:hidden" />
                                    <span className="text-sm font-medium mt-1 whitespace-nowrap">My Cookbooks</span>
                                </button>

                                {/* 3. My Synced Feed */}
                                <button 
                                    onClick={() => handleTabChange('feed')} 
                                    className={`
                                      ${activeTab === 'feed' ? 'bg-emerald-100 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-600'}
                                      flex flex-col items-center justify-center p-3 rounded-lg border 
                                      lg:border-b-2 lg:bg-transparent lg:rounded-none lg:p-0 lg:border-transparent lg:py-4 lg:px-1
                                      lg:${activeTab === 'feed' ? 'border-emerald-500 text-emerald-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    <Rss size={20} className="lg:hidden" />
                                    <span className="text-sm font-medium mt-1 whitespace-nowrap">My Synced Feed</span>
                                </button>

                                {/* 4. Sync Settings */}
                                <button 
                                    onClick={() => handleTabChange('sync')} 
                                    className={`
                                      ${activeTab === 'sync' ? 'bg-emerald-100 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-600'}
                                      flex flex-col items-center justify-center p-3 rounded-lg border 
                                      lg:border-b-2 lg:bg-transparent lg:rounded-none lg:p-0 lg:border-transparent lg:py-4 lg:px-1
                                      lg:${activeTab === 'sync' ? 'border-emerald-500 text-emerald-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    <Settings2 size={20} className="lg:hidden" />
                                    <span className="text-sm font-medium mt-1 whitespace-nowrap">Sync Settings</span>
                                </button>

                                {/* 5. Profile */}
                                <button 
                                    onClick={() => handleTabChange('profile')} 
                                    className={`
                                      ${activeTab === 'profile' ? 'bg-emerald-100 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-600'}
                                      flex flex-col items-center justify-center p-3 rounded-lg border 
                                      lg:border-b-2 lg:bg-transparent lg:rounded-none lg:p-0 lg:border-transparent lg:py-4 lg:px-1
                                      lg:${activeTab === 'profile' ? 'border-emerald-500 text-emerald-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    <User size={20} className="lg:hidden" />
                                    <span className="text-sm font-medium mt-1 whitespace-nowrap">Profile</span>
                                </button>
                            </div>
                        </div>
                                
                        {/* --- Tab content rendering (no change needed here) --- */}
                        {
                          (() => {
                            switch(activeTab) {
                              case 'feed':
                                return <CreatorFeedTab userId={session.user.id} refreshKey={refreshFeedKey} />;
                              case 'sync':
                                return <SyncTab creator={creatorProfile} checkUserAndCreatorStatus={checkUserAndCreatorStatus} onSyncComplete={triggerFeedRefresh} />;
                              case 'profile':
                                return <ProfileTab creator={creatorProfile} />;
                              case 'cookbooks':
                                return <CookbooksTab />;
                              case 'recipes':
                                return <RecipesTab session={session} refreshData={checkUserAndCreatorStatus} />;
                              default:
                                // FIX: Default to recipes to match our default state
                                return <RecipesTab session={session} refreshData={checkUserAndCreatorStatus} />;
                            }
                          })()
                        }
                    </div>
                );
                return <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border w-full max-w-2xl text-center">Your application was not approved.</div>;
            default:
                return <div>An unknown error occurred.</div>;
        }
    };
    
    return (
        <>
           {renderContent()}
        </>
    );
}

export default function CreatorPage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center items-center w-full min-h-screen">
        <Loader2 className="animate-spin text-emerald-500" size={32} />
      </div>
    }>
      <CreatorPageContent />
    </Suspense>
  );
}