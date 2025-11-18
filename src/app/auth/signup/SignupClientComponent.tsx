'use client'

// --- ADDED THESE IMPORTS ---
import React, { useState, FormEvent, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
// ----------------------------

import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import AnimatedLogo from '@/components/AnimatedLogo';
import Link from 'next/link';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import GradientText from '../../components/GradientText';
import { AuthError } from '@supabase/supabase-js';
import { Browser } from '@capacitor/browser';

type Provider = 'google' | 'facebook' | 'apple';

export default function SignupClientComponent() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // --- NEW: HOOK TO READ URL PARAMS ---
  const searchParams = useSearchParams();

  // --- NEW: EFFECT TO CAPTURE REFERRAL CODE ---
  useEffect(() => {
    // Check if the URL has a `ref` parameter
    const refCode = searchParams.get('ref');
    if (refCode) {
      // Save it to localStorage so we can use it after signup
      localStorage.setItem('referral_code', refCode);
      console.log('Referral code captured:', refCode);
    }
  }, [searchParams]);

  // --- REVISED handleSocialLogin ---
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
        // user to return via the deep link. We can set loading to false 
        // as our "job" (opening the browser) is done.
        setLoading(false);

      } else if (!isMobileApp && data.url) {
        // On web, Supabase client handles the redirect (this is default)
        // No action needed here as the redirect will have already started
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
      
      // 2. CHECK FOR REFERRAL (This is the new part)
      const refCode = localStorage.getItem('referral_code');
      if (signUpData.user && refCode) {
        // We have a new user and a referral code. Link them.
        console.log(`Linking user ${signUpData.user.id} with ref code ${refCode}`);
        
        const { error: linkError } = await supabase.rpc('link_user_on_signup', {
          user_id_to_link: signUpData.user.id,
          referral_code_to_check: refCode
        });

        if (linkError) {
          // This isn't critical, so just log it and continue
          console.error('Failed to link referral:', linkError.message);
        } else {
          // Success! Clear the code so it's not used again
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
          <div className="w-40 h-40 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
          <p className="text-[#e6f8f2] text-center text-lg">SAVE • COOK • SHARE</p>
        </div>
        {/* Bottom form section */}
        <div className="bg-white rounded-t-3xl px-6 py-8 flex-1 shadow-2xl">
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Start Your Journey</h2>
          {/* Form */}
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
            {/* Message Display */}
            {message && (
              <div className={`
                mt-4 p-4 rounded-xl text-center font-medium
                ${
                  message.includes('Check')
                    ? 'bg-[#e6f8f2] text-[#0e9c6f] border border-[#2fd29c] text-base' // Green for success
                    : 'bg-red-50 text-red-800 border border-red-200 text-base' // Red for errors
                }
              `}>
                <p>{message}</p>
                {message.includes('Check') && (
                  <p className="text-sm font-normal mt-1">Check spam folder, just in case!</p>
                )}
              </div>
            )}
          </form>
          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
            <div className="relative flex justify-center text-sm"><span className="px-4 bg-white text-gray-500 font-medium">Or continue with</span></div>
          </div>
          {/* Social Buttons */}
            <div className="space-y-3">
           <button type="button" onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition text-base font-medium">
                <div className="w-5 h-5">
                    <svg viewBox="0 0 24 24" className="w-full h-full">
                        <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                </div>
              Continue with Google
            </button>
           {/* <button type="button" onClick={() => handleSocialLogin('facebook')} className="w-full flex items-center justify-center gap-3 py-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition text-base font-medium">
                <div className="w-5 h-5 bg-[#1877f2] rounded-full flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3 h-3 fill-white">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                </div>
              Continue with Facebook
            </button>*/}
            <button 
              type="button"
              onClick={() => handleSocialLogin('apple')} 
              className="w-full flex items-center justify-center gap-3 py-4 border border-gray-800 bg-black text-white rounded-xl hover:bg-gray-800 transition text-base font-medium"
            >
              <div className="w-5 h-5">
                <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
                  <path d="M19.35,14.35c-1.3,0-2.43,0.8-3.23,1.9c-0.43,0.59-0.8,1.29-1.04,2.05c-0.1,0.31-0.19,0.63-0.26,0.96 c-0.28,1.23-0.07,2.53,0.6,3.65c0.88,1.45,2.3,2.55,4.13,2.55c0.2,0,0.39-0.02,0.58-0.05c1.7-0.23,3.12-1.3,3.88-2.6 c-1.48-0.9-2.4-2.58-2.4-4.45C21.58,15.86,20.59,14.35,19.35,14.35z M12.63,0.18C10.13,0.04,7.23,1.54,5.6,3.83 C3.8,6.38,3.54,9.87,5.2,12.3c1.53,2.24,4.1,3.7,6.5,3.78c0.2,0.01,0.4-0.01,0.59-0.02c2.2-0.15,4.39-1.63,5.85-3.5 c-0.04-0.02-0.08-0.04-0.12-0.07c-1.8-1.2-2.93-3.2-2.93-5.45C15.19,4.01,13.89,0.32,12.63,0.18z" />
                </svg>
              </div>
              Continue with Apple
            </button>
          </div>
                    {/* Login Link */}
          <div className="mt-8 text-center">
            <p className="text-gray-600 text-base">Already have an account?{' '}
              <Link href="/auth/login" className="text-[#10b981] font-semibold hover:text-[#0e9c6f]">Log in</Link>
            </p>
          </div>
          {/* Terms */}
          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500 leading-relaxed">
              By creating an account, you agree to our{' '}
              <Link href="/terms" className="text-[#10b981] hover:underline">Terms of Service</Link>{' '}
              and{' '}
              <Link href="/privacy" className="text-[#10b981] hover:underline">Privacy Policy</Link>
            </p>
          </div>
        </div>
      </div>
    );
  } else {
      // --- BROWSER LAYOUT (Handles Mobile & Desktop Responsively) ---
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-4xl flex flex-col md:flex-row rounded-2xl shadow-2xl overflow-hidden bg-white">

          {/* LEFT (BRANDING) PANEL - Always rendered in DOM, shown only on md+ */}
          <div
            className="hidden md:flex flex-col items-center justify-center w-full md:w-1/2 bg-gradient-to-br from-[#ff332b] to-[#f1b341] text-white p-12"
          >
            <div className="w-48 h-48 mb-2">
              <AnimatedLogo /> {/* Desktop Logo */}
            </div>
            <h1 className="text-4xl font-bold">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
            <p className="mt-2 text-[#e6f8f2] text-center">SAVE • COOK • SHARE</p>
          </div>

          {/* RIGHT (FORM) PANEL */}
          <div className="w-full md:w-1/2 p-6 sm:p-8">
              {/* Mobile Branding - Shown only below md */}
            <div className="md:hidden flex flex-col items-center justify-center pb-6">
              <div className="w-24 h-24 mb-4"><AnimatedLogo /></div>
              <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
                Get
                <span className="text-[#10b981]"> <GradientText> Covered</GradientText></span>
              </h1>
              <p className="text-gray-600 text-center text-lg">
                SAVE • COOK • SHARE
              </p>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-6">Start Your Journey</h2>
            {/* Form */}
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label htmlFor="email-desktop" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input id="email-desktop" type="email" required placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#10b981]" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div>
                <label htmlFor="password-desktop" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input id="password-desktop" type="password" required minLength={6} placeholder="Create a password (min. 6 characters)" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#10b981]" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="w-full py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium mt-2 disabled:opacity-50">
                {loading ? 'Creating Account…' : 'Create Account'}
              </button>
              {/* Message Display */}
              {message && (
                <div className={`
                  mt-4 p-4 rounded-lg text-center font-medium
                  ${
                    message.includes('Check')
                      ? 'bg-[#e6f8f2] text-[#0e9c6f] border border-[#2fd29c] text-base' // Green for success
                      : 'bg-red-100 text-red-800 text-base' // Red for errors
                  }
                `}>
                  <p>{message}</p>
                  {message.includes('Check') && (
                    <p className="text-sm font-normal mt-1">Check spam folder, just in case!</p>
                  )}
                </div>
              )}
            </form>
            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
              <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or</span></div>
            </div>
            {/* Social Buttons */}
        <div className="space-y-3">
              <button type="button" onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">
                  <div className="w-5 h-5">
                      <svg viewBox="0 0 24 24" className="w-full h-full">
                          <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                          <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                          <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                      </svg>
                  </div>
                  Sign up with Google
              </button>
              {/*<button type="button" onClick={() => handleSocialLogin('facebook')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">
                  <div className="w-5 h-5 bg-[#1877f2] rounded-full flex items-center justify-center">
                      <svg viewBox="0 0 24 24" className="w-3 h-3 fill-white">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                  </div>
                  Sign up with Facebook
              </button>*/}
              <button type="button" onClick={() => handleSocialLogin('apple')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-800 bg-black text-white rounded-lg hover:bg-gray-800 transition text-sm">
                Sign up with Apple
              </button>
            </div>  
            {/* Login Link */}
            <div className="mt-6 text-center text-sm">
              <p className="text-gray-600">Already have an account?{' '}
                <Link href="/auth/login" className="text-[#10b981] font-medium hover:text-[#0e9c6f]">Log in</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }
}