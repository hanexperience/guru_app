'use client'

// --- IMPORTS ---
import React, { useState, FormEvent, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import AnimatedLogo from '@/components/AnimatedLogo';
import Link from 'next/link';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import GradientText from '../../components/GradientText';
import { AuthError } from '@supabase/supabase-js';
import { Browser } from '@capacitor/browser';
import { motion } from 'framer-motion';
import { TrendingUp, ShieldCheck, ShoppingBasket, Info } from 'lucide-react';
import Image from 'next/image';

type Provider = 'google' | 'facebook' | 'apple';

/**
 * NEW: SignupValuePreview Component
 * Displays real-time price volatility (previously referred to as Gouging) 
 * using the 'Market Insight' framing to demonstrate value to new users.
 */
const SignupValuePreview = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getSampleItem() {
      try {
        // Fetch real volatility data from the existing RPC
        const { data: gouge, error } = await supabase.rpc('get_daily_gouge');
        
        if (gouge) {
          setData(gouge);
        }
      } catch (err) {
        console.error("Value preview error:", err);
      } finally {
        setLoading(false);
      }
    }
    getSampleItem();
  }, []);

  if (loading || !data) return null;

  const percentage = ((data.currentPrice - data.previousLow) / data.previousLow) * 100;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }} 
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-white shadow-xl"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-emerald-400" size={18} />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Market Insight</span>
        </div>
        <div className="bg-white/20 px-2 py-1 rounded text-[9px] font-bold uppercase">
          {data.vendor}
        </div>
      </div>

      <div className="flex gap-4 items-center mb-5">
        <div className="relative w-16 h-16 bg-white rounded-xl p-2 shrink-0 shadow-inner">
          <Image src={data.image_url} alt={data.name} fill className="object-contain p-1" />
        </div>
        <div>
          <h4 className="font-bold text-sm leading-tight mb-0.5 line-clamp-2">{data.name}</h4>
          <p className="text-white/60 text-[10px]">Price volatility detected this week</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-emerald-500/10 rounded-xl p-3 border border-emerald-500/20">
          <p className="text-[9px] uppercase font-black text-emerald-400/80 mb-1">Fair Price</p>
          <p className="text-xl font-black text-emerald-400">${data.previousLow.toFixed(2)}</p>
        </div>
        <div className="bg-red-500/10 rounded-xl p-3 border border-red-500/20">
          <p className="text-[9px] uppercase font-black text-red-800/80 mb-1">Current Peak</p>
          <p className="text-xl font-black text-red-800">${data.currentPrice.toFixed(2)}</p>
        </div>
      </div>

      <div className="flex items-start gap-3 bg-white/5 rounded-xl p-3 border border-white/10">
        <div className="bg-emerald-500 rounded-full p-1 mt-0.5">
           <TrendingUp className="text-white" size={12} />
        </div>
        <p className="text-[11px] leading-relaxed text-white/90">
          Stay on track with actual pricing. Users save by avoiding <strong>{percentage.toFixed(0)}% spikes</strong> on pantry staples.
        </p>
      </div>
    </motion.div>
  );
};

export default function SignupClientComponent() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // --- PREVIOUS: HOOK TO READ URL PARAMS ---
  const searchParams = useSearchParams();

  // --- PREVIOUS: EFFECT TO CAPTURE REFERRAL CODE ---
  useEffect(() => {
    // Check if the URL has a `ref` parameter
    const refCode = searchParams.get('ref');
    if (refCode) {
      // Save it to localStorage so we can use it after signup
      localStorage.setItem('referral_code', refCode);
      console.log('Referral code captured:', refCode);
    }
  }, [searchParams]);

  // --- PREVIOUS handleSocialLogin ---
  const handleSocialLogin = async (provider: Provider) => {
    setLoading(true);
    setMessage(null);

    const redirectUrl = isMobileApp
      ? 'com.covered.app://auth/callback'
      : `${window.location.origin}/auth/callback`;

    try {
      // 1. Get the OAuth provider URL from Supabase
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectUrl,
          // Tell Supabase not to redirect automatically on mobile
          skipBrowserRedirect: isMobileApp, 
        },
      });

      if (error) throw error;

      // 2. If we are on mobile and got a URL, use the Capacitor Browser plugin
      if (isMobileApp && data.url) {
        // This opens the SFSafariViewController (iOS) / ChromeCustomTabs (Android)
        await Browser.open({ url: data.url, windowName: '_self' });
        
        // The plugin flow doesn't throw an error; we just wait for the 
        // user to return via the deep link.
        setLoading(false);

      } else if (!isMobileApp && data.url) {
        // On web, Supabase client handles the redirect
      } else {
        throw new Error("Could not get OAuth URL");
      }

    } catch (err) {
      console.error("Social login error:", err);
      setMessage("Could not start social login. Please try again.");
      setLoading(false);
    }
  };

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);

    const redirectUrl = isMobileApp
      ? 'com.covered.app://auth/callback'
      : `${window.location.origin}/auth/callback`;

    try {
      // 1. Sign up the user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (signUpError) throw signUpError;
      
      // 2. CHECK FOR REFERRAL
      const refCode = localStorage.getItem('referral_code');
      if (signUpData.user && refCode) {
        console.log(`Linking user ${signUpData.user.id} with ref code ${refCode}`);
        
        const { error: linkError } = await supabase.rpc('link_user_on_signup', {
          user_id_to_link: signUpData.user.id,
          referral_code_to_check: refCode
        });

        if (linkError) {
          console.error('Failed to link referral:', linkError.message);
        } else {
          localStorage.removeItem('referral_code');
        }
      }

      // 3. Show success message
      setMessage('Check your email for a confirmation link.');

    } catch (err) {
      const authError = err as AuthError;
      console.error("Signup error:", err);
      setMessage(authError.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  // --- NATIVE MOBILE APP LAYOUT ---
  if (isMobileApp === true) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col font-sans">
        {/* Top section */}
        <div className="flex flex-col items-center justify-center px-6 pt-10 pb-6">
          <div className="w-24 h-24 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
          <p className="text-[#e6f8f2] text-center text-lg mb-4">SAVE • COOK • SHARE</p>
          
          {/* New Value Preview - High Volatility Product */}
          <div className="w-full max-w-sm">
            <SignupValuePreview />
          </div>
        </div>
        
        {/* Bottom form section */}
        <div className="bg-white rounded-t-3xl px-6 py-8 flex-1 shadow-2xl">
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Start Your Journey</h2>
          
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label htmlFor="email-native" className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
              <input id="email-native" type="email" required placeholder="Enter your email" className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent text-base" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="password-native" className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input id="password-native" type="password" required minLength={6} placeholder="Create a secure password" className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent text-base" value={password} onChange={e => setPassword(e.target.value)} />
              <p className="text-xs text-gray-500 mt-1">Must be at least 6 characters long</p>
            </div>
            <button type="submit" disabled={loading} className="w-full py-4 bg-[#10b981] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-6 disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
            {message && (
              <div className={`mt-4 p-4 rounded-xl text-center font-medium ${message.includes('Check') ? 'bg-[#e6f8f2] text-[#0e9c6f] border border-[#2fd29c]' : 'bg-red-50 text-red-800 border border-red-200'}`}>
                <p>{message}</p>
                {message.includes('Check') && <p className="text-sm font-normal mt-1">Check spam folder, just in case!</p>}
              </div>
            )}
          </form>

          <div className="relative my-6 text-center">
             <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
             <span className="relative px-4 bg-white text-gray-500 font-medium text-sm">Or continue with</span>
          </div>

          <div className="space-y-3">
            <button type="button" onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition text-base font-medium">Sign Up with Google</button>
            <button type="button" onClick={() => handleSocialLogin('apple')} className="w-full flex items-center justify-center gap-3 py-4 border border-gray-800 bg-black text-white rounded-xl hover:bg-gray-800 transition text-base font-medium">Sign Up with Apple</button>
          </div>

          <div className="mt-8 text-center pb-8">
            <p className="text-gray-600 text-base">Already have an account? <Link href="/auth/login" className="text-[#10b981] font-semibold hover:text-[#0e9c6f]">Log in</Link></p>
          </div>
        </div>
      </div>
    );
  } else {
    // --- BROWSER LAYOUT (Handles Mobile & Desktop Responsively) ---
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-0 md:p-4 font-sans">
        <div className="w-full max-w-5xl flex flex-col md:flex-row md:rounded-3xl shadow-2xl overflow-hidden bg-white min-h-screen md:min-h-0">

          {/* LEFT (BRANDING) PANEL - Desktop Only */}
          <div className="hidden md:flex flex-col items-center justify-center w-full md:w-1/2 bg-gradient-to-br from-[#ff332b] to-[#f1b341] text-white p-12 overflow-y-auto">
            <div className="w-32 h-32 mb-4">
              <AnimatedLogo />
            </div>
            <h1 className="text-4xl font-black mb-2 text-center">Get <span className="text-emerald-400"><GradientText> Covered</GradientText></span></h1>
            <p className="mb-8 text-[#e6f8f2] text-center font-medium opacity-90">SAVE • COOK • SHARE</p>
            
            <div className="w-full max-w-sm space-y-6">
              <div className="text-center">
                <p className="text-sm font-bold bg-black/10 inline-block px-3 py-1 rounded-full border border-white/20">
                  Why join Covered?
                </p>
              </div>
              
              <SignupValuePreview />
              
              <div className="flex flex-col gap-4 text-sm text-white/80 px-2">
                <div className="flex gap-3">
                  <ShoppingBasket size={18} className="shrink-0 text-emerald-400" />
                  <p><strong>Real-time tracking</strong> across major supermarkets.</p>
                </div>
                <div className="flex gap-3">
                  <Info size={18} className="shrink-0 text-emerald-400" />
                  <p>Understand the <strong>actual cost</strong> of your groceries.</p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL (FORM + MOBILE VISIBILITY FIX) */}
          <div className="w-full md:w-1/2 flex flex-col">
            
            {/* MOBILE HEADER - Fixed for visibility */}
            <div className="md:hidden flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#ff332b] to-[#f1b341] text-white">
              <div className="w-20 h-20 mb-4"><AnimatedLogo /></div>
              <h1 className="text-3xl font-bold text-center mb-2">Get <span className="text-emerald-300">Covered</span></h1>
              <p className="mb-6 text-[#e6f8f2] text-center text-sm font-medium">SAVE • COOK • SHARE</p>
              <div className="w-full max-w-sm mt-4">
                <SignupValuePreview />
              </div>
            </div>

            <div className="p-8 sm:p-12 flex-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-8">Start Your Journey</h2>
              
              <form onSubmit={handleSignUp} className="space-y-5">
                <div>
                  <label htmlFor="email-desktop" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Email</label>
                  <input id="email-desktop" type="email" required placeholder="Your email address" className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10b981] transition-all" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="password-desktop" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Password</label>
                  <input id="password-desktop" type="password" required minLength={6} placeholder="Min. 6 characters" className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10b981] transition-all" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <button type="submit" disabled={loading} className="w-full py-4 bg-[#10b981] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-bold text-lg mt-2 disabled:opacity-50">
                  {loading ? 'Creating Account…' : 'Create Free Account'}
                </button>
                {message && (
                  <div className={`mt-4 p-4 rounded-xl text-center font-medium ${message.includes('Check') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-800'}`}>
                    <p>{message}</p>
                  </div>
                )}
              </form>

              <div className="relative my-8 text-center">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
                <span className="relative px-4 bg-white text-gray-400 font-bold text-xs uppercase tracking-widest">Or Sign Up With</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={() => handleSocialLogin('google')} className="flex items-center justify-center gap-2 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition text-sm font-bold">
                    <div className="w-5 h-5">
                        <svg viewBox="0 0 24 24" className="w-full h-full">
                            <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                            <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                    </div>
                    Google
                </button>
                <button type="button" onClick={() => handleSocialLogin('apple')} className="flex items-center justify-center gap-2 py-3 bg-black text-white rounded-xl hover:bg-gray-800 transition text-sm font-bold">
                  Apple
                </button>
              </div>  

              {/* PREVIOUS: Commented out social login options */}
              {/* <div className="mt-4">
                  <button type="button" onClick={() => handleSocialLogin('facebook')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">
                      Facebook
                  </button>
              </div> */}

              <div className="mt-8 text-center text-sm">
                <p className="text-gray-500">Already have an account? <Link href="/auth/login" className="text-[#10b981] font-bold hover:underline">Log in</Link></p>
              </div>
            </div>
          </div>

        </div>
      </div>
    );
  }
}