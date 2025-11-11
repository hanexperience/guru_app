// app/auth/login/LoginClientComponent.tsx

'use client'

import React, { useState, useEffect, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import AnimatedLogo from '@/components/AnimatedLogo';
import Link from 'next/link';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { AuthError } from '@supabase/supabase-js';
import GradientText from '../../components/GradientText';
import { Browser } from '@capacitor/browser'; // <-- IMPORT FOR IN-APP BROWSER

type Provider = 'google' | 'facebook' | 'apple';

export default function LoginClientComponent() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState('password');
  const [isResetMode, setIsResetMode] = useState(false);

  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'invalid_link') {
      setMessage("That verification link has expired or is invalid. Please log in with your email and password.");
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
            await Browser.open({ url: data.url, windowName: '_self' });
            setLoading(false); // Job is done (opening browser)
        
        } else if (!isMobileApp && data.url) {
            // On web, Supabase client handles redirect
        } else {
            throw new Error("Could not get OAuth URL");
        }

    } catch (err) {
        console.error("Social login error:", err);
        setMessage("Could not start social login. Please try again.");
        setLoading(false);
    }
  };

  // --- REVISED handleLogin ---
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);

    const redirectUrl = isMobileApp
        ? 'com.covered.app://auth/callback'
        : `${window.location.origin}/auth/callback`;

    try {
        if (loginMethod === 'password') {
            const { data: loginData, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;

            if (loginData?.user) {
                const { data: userData, error: userError } = await supabase
                    .from('users')
                    .select('onboarding_complete')
                    .eq('user_id', loginData.user.id)
                    .single();

                if (userError && userError.code !== 'PGRST116') {
                    console.error("Error fetching user profile:", userError);
                    router.replace('/grocery-onboarding'); // Fallback
                    return; // Note: setLoading(false) is not called here on purpose
                }

                if (userData?.onboarding_complete) {
                    router.replace('/smart_groceries');
                } else {
                    router.replace('/grocery-onboarding');
                }
                 return; // Note: setLoading(false) is not called here on purpose

            } else {
                console.error("Password login successful but no user data returned.");
                setMessage('Login successful, but could not retrieve user data. Redirecting...');
                setTimeout(() => router.replace('/'), 2000);
                // Keep loading until redirect timer
            }

        } else { // Magic Link
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: {
                    emailRedirectTo: redirectUrl,
                }
            });
            if (error) throw error;
            setMessage('Check your email for the magic link.');
            // We set loading false here because the action is complete
            setLoading(false); // <-- FIX: Ensure this runs on success
        }
    } catch (err) {
        const authError = err as AuthError;
        console.error("Login error:", err);
        setMessage(authError.message || 'Login failed. Please try again.');
        setLoading(false); // Set false on any error
    }
    // Note: We intentionally do NOT set loading to false in the password 
    // success case, as the page is navigating away. The loading state 
    // should persist until the new page loads.
  };

  // --- Handle password reset request ---
  const handlePasswordReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);

    const resetRedirectUrl = `${window.location.origin}/auth/reset-password`;

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: resetRedirectUrl,
      });

      if (error) throw error;
      setMessage('Check your email for a password reset link.');

    } catch (err) {
      const authError = err as AuthError;
      console.error("Password reset error:", err);
      setMessage(authError.message || 'Failed to send reset link. Please try again.');
    } finally {
      // Always stop loading after attempt
      setLoading(false);
    }
  };

if (isMobileApp === true) {
    // --- NATIVE APP LAYOUT ---
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col">
        {/* Top section */}
        <div className="flex flex-col items-center justify-center px-6 pt-10 pb-6">
          <div className="w-40 h-40 mb-4"><AnimatedLogo /></div>
          <h1 className="text-3xl font-bold text-white mb-2">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
          <p className="text-[#e6f8f2] text-center text-lg">SAVE • COOK • SHARE</p>
        </div>
        {/* Bottom form section */}
        <div className="bg-white rounded-t-3xl px-6 py-8 flex-1">
          {/* --- Conditionally render Login or Reset view --- */}
          {isResetMode ? (
            <>
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Reset Password</h2>
              <form onSubmit={handlePasswordReset} className="space-y-4">
                <div>
                  <label htmlFor="email-native-reset" className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  <input
                    id="email-native-reset"
                    type="email"
                    required
                    placeholder="Enter your email"
                    className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent text-base"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-[#24de75] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
              <div className="mt-4 text-center">
                <button onClick={() => {setIsResetMode(false); setMessage(null);}} className="text-sm text-[#10b981] font-semibold hover:text-[#0e9c6f]">
                  Back to Log In
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Welcome Back</h2>
              {/* Toggle */}
              <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => { setLoginMethod('password'); setMessage(null); }}
                  className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${
                    loginMethod === 'password' ? 'bg-[#24de75] text-white shadow-md' : 'text-gray-600'
                  }`}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginMethod('magic'); setMessage(null); }}
                  className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${
                    loginMethod === 'magic' ? 'bg-[#24de75] text-white shadow-md' : 'text-gray-600'
                  }`}
                >
                  Magic Link
                </button>
              </div>
              {/* Form */}
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="email-native" className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  <input
                    id="email-native"
                    type="email"
                    required
                    placeholder="Enter your email"
                    className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent text-base"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {loginMethod === 'password' && (
                  <div>
                    <label htmlFor="password-native" className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                    <input
                      id="password-native"
                      type="password"
                      required
                      placeholder="Enter your password"
                      className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#24de75] focus:border-transparent text-base"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <div className="text-right mt-2">
                       <button
                          type="button"
                          onClick={() => {setIsResetMode(true); setMessage(null);}}
                          className="text-sm text-[#10b981] font-semibold hover:text-[#0e9c6f]"
                        >
                          Forgot password?
                        </button>
                    </div>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-[#24de75] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Logging in...' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log In'}
                </button>
              </form>
              {/* Divider and Social Buttons */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
                <div className="relative flex justify-center text-sm"><span className="px-4 bg-white text-gray-500 font-medium">Or continue with</span></div>
              </div>
              {/* Social Buttons */}
             <div className="space-y-3">
                <button 
                  type="button"
                  onClick={() => handleSocialLogin('apple')} 
                  className="w-full flex items-center justify-center gap-3 py-4 border border-gray-900 bg-black text-white rounded-xl hover:bg-gray-800 transition text-base font-medium"
                >
                  <div className="w-5 h-5">
                    <svg viewBox="0 0 24 24" className="w-full h-full fill-white">
                      <path d="M12.01 18.23c-.76 0-1.5-.2-2.19-.61-.68-.42-1.22-.98-1.59-1.66-.37-.69-.56-1.46-.56-2.31 0-.84.2-1.6.59-2.28.39-.68.93-1.22 1.6-1.61.69-.39 1.45-.59 2.28-.59.2 0 .4.01.6.04.18.02.36.05.52.1.17.05.32.11.47.19.14.08.28.17.42.28.12.1.24.21.36.33-.14.11-.28.23-.42.36-.14.13-.28.27-.42.42-.14.15-.28.3-.42.45-.14.15-.27.3-.4.43-.15.15-.28.29-.4.42-.13.13-.24.26-.35.39-.11.13-.2.26-.29.39-.09.13-.17.26-.23.38-.07.13-.12.26-.16.39-.04.13-.07.26-.09.39-.02.13-.03.26-.03.39 0 .15.02.3.05.45.03.15.08.3.14.45.06.15.14.3.23.44.09.14.2.28.32.41.12.13.26.25.42.36.16.11.33.21.52.29.19.08.39.15.61.19.22.04.45.07.69.07.76 0 1.5-.2 2.19-.61.68-.42 1.22-.98 1.59-1.66.37-.69.56-1.46.56-2.31 0-.04 0-.09-.01-.13-.01-.04-.01-.09-.02-.13-.01-.04-.02-.09-.04-.13-.02-.04-.04-.09-.06-.13-.18-1.2-.56-2.22-1.14-3.08-.58-.86-1.32-1.52-2.2-1.99-.44-.23-.9-.4-1.38-.51-.48-.11-.98-.16-1.48-.16-.92 0-1.78.16-2.58.48-.8.32-1.49.79-2.07 1.41-.58.62-1.03 1.36-1.33 2.21-.3.85-.45 1.77-.45 2.76 0 1.13.25 2.16.74 3.08.49.92 1.16 1.7 2 2.33.84.63 1.8 1.1 2.86 1.4.29.08.58.15.88.19.3.04.6.06.9.06.26 0 .52-.02.78-.05.26-.03.51-.08.75-.14.24-.06.48-.14.7-.22.23-.08.44-.18.65-.29.21-.11.4-.24.58-.38.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51.12-.18.22-.37.31-.57.09-.2.16-.4.21-.61.05-.21-.08-.42-.08-.63 0-.3-.04-.59-.11-.87-.07-.28-.18-.54-.31-.79-.13-.25-.29-.48-.48-.69-.19-.21-.4-.4-.64-.56-.24-.16-.49-.3-.76-.41-.27-.11-.55-.19-.84-.24-.29-.05-.58-.08-.88-.08-.26 0-.52.02-.78.05-.26.03-.51-.08-.75-.14-.24-.06-.48-.14-.7.22-.23-.08-.44.18-.65.29-.21-.11-.4-.24.58-.38-.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51-.12-.18-.22-.37-.31-.57-.09-.2-.16-.4-.21-.61-.05-.21-.08-.42-.08-.63 0-.32.05-.62.14-.91.09-.29.23-.56.4-.81.17-.25.38-.47.61-.67.23-.2.48-.38.75-.52.27-.14.56-.25.86-.33.3-.08.6-.14.92-.17.32-.03.63-.05.95-.05.78 0 1.5.19 2.16.56.66.37 1.2.9 1.62 1.57.42.67.63 1.45.63 2.34 0 .8-.19 1.54-.56 2.22-.37.68-.9 1.23-1.58 1.64-.68.41-1.44.61-2.28.61zM14.9 4.31c.02.09.04.18.04.28 0 .46-.16.88-.47 1.25-.31.37-.7.56-1.15.56-.09 0-.18-.01-.28-.04-.42-.11-.77-.32-1.05-.64-.28-.32-.42-.7-.42-1.15 0-.44.16-.84.48-1.21.32-.37.7-.56 1.15-.56.09 0 .18.01.28.04.1.02.19.05.28.09.1.04.18.08.26.14.08.06.15.12.21.19.06.07.11.14.16.22z"/>
                    </svg>
                  </div>
                  Continue with Apple
                </button>
    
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
            
              </div>
              {/* Signup Link */}
              <div className="mt-8 text-center">
                <p className="text-gray-600 text-base">Don't have an account?{' '}
                    <Link href="/auth/signup" className="text-[#10b981] font-semibold hover:text-[#0e9c6f]">Sign up</Link>
                </p>
              </div>
            </>
          )}

          {/* Message Display (shared between login and reset) */}
          {message && (
             <div className={`
               mt-4 p-4 rounded-xl text-center font-medium
               ${
                 message.includes('Check') || message.includes('link has expired')
                   ? 'bg-blue-50 text-blue-800 border border-blue-200 text-base'
                   : message.includes('failed') || message.includes('Invalid') // Handle common errors as red
                   ? 'bg-red-50 text-red-800 border border-red-200 text-base'
                   : 'bg-gray-100 text-gray-700 border border-gray-200 text-base' // Default neutral
               }
             `}>
              <p>{message}</p>
              {message.includes('Check') && (
                <p className="text-sm font-normal mt-1">Check spam folder, just in case!</p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  } else {
    // --- BROWSER LAYOUT ---
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl flex flex-col md:flex-row rounded-2xl shadow-2xl overflow-hidden bg-white">

          {/* LEFT (BRANDING) PANEL */}
          <div
            className="hidden md:flex flex-col items-center justify-center w-full md:w-1/2 bg-gradient-to-br from-[#ff332b] to-[#f1b341] text-white p-12"
          >
            <div className="w-48 h-48 mb-2">
              <AnimatedLogo />
            </div>
            <h1 className="text-4xl font-bold">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
            <p className="mt-2 text-[#e6f8f2] text-center">SAVE • COOK • SHARE</p>
          </div>

          {/* RIGHT (FORM) PANEL */}
          <div className="w-full md:w-1/2 p-6 sm:p-8">
             {/* Mobile Branding */}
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

            {/* --- Conditionally render Login or Reset view --- */}
            {isResetMode ? (
              <>
                <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-6">Reset Password</h2>
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div>
                    <label htmlFor="email-desktop-reset" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input id="email-desktop-reset" type="email" required placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <button type="submit" disabled={loading} className="w-full py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium mt-2 disabled:opacity-50">
                    {loading ? 'Sending…' : 'Send Reset Link'}
                  </button>
                </form>
                <div className="mt-4 text-center">
                  <button onClick={() => {setIsResetMode(false); setMessage(null);}} className="text-sm text-[#10b981] font-semibold hover:text-[#0e9c6f]">
                    Back to Log In
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-4">Welcome Back</h2>
                {/* Toggle */}
                <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
                  <button
                      type="button"
                      onClick={() => { setLoginMethod('password'); setMessage(null); }}
                      className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${ loginMethod === 'password' ? 'bg-[#24de75] text-white shadow-md' : 'text-gray-600'}`}
                  >
                      Password
                  </button>
                  <button
                      type="button"
                      onClick={() => { setLoginMethod('magic'); setMessage(null); }}
                      className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${ loginMethod === 'magic' ? 'bg-[#24de75] text-white shadow-md' : 'text-gray-600'}`}
                  >
                      Magic Link
                  </button>
                </div>
                {/* Form */}
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label htmlFor="email-desktop" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input id="email-desktop" type="email" required placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  {loginMethod === 'password' && (
                    <div>
                      <label htmlFor="password-desktop" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                      <input id="password-desktop" type="password" required placeholder="Your password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]" value={password} onChange={(e) => setPassword(e.target.value)} />
                       <div className="text-right mt-2">
                           <button
                             type="button"
                             onClick={() => {setIsResetMode(true); setMessage(null);}}
                             className="text-sm text-[#10b981] font-semibold hover:text-[#0e9c6f]"
                           >
                             Forgot password?
                           </button>
                       </div>
                    </div>
                  )}
                  <button type="submit" disabled={loading} className="w-full py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium mt-2 disabled:opacity-50">
                    {loading ? 'Logging in…' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log in'}
                  </button>
                </form>
                {/* Divider and Social Buttons */}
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
                    Log in with Google
                  </button>
                 <button 
                    type="button" 
                    onClick={() => handleSocialLogin('apple')} 
                    className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-900 bg-black text-white rounded-lg hover:bg-gray-800 transition text-sm font-medium"
                  >
                    <div className="w-5 h-5">
                        <svg viewBox="0 0 24 24" className="w-full h-full fill-white">
                          <path d="M12.01 18.23c-.76 0-1.5-.2-2.19-.61-.68-.42-1.22-.98-1.59-1.66-.37-.69-.56-1.46-.56-2.31 0-.84.2-1.6.59-2.28.39-.68.93-1.22 1.6-1.61.69-.39 1.45-.59 2.28-.59.2 0 .4.01.6.04.18.02.36.05.52.1.17.05.32.11.47.19.14.08.28.17.42.28.12.1.24.21.36.33-.14.11-.28.23-.42.36-.14.13-.28.27-.42.42-.14.15-.28.3-.42.45-.14.15-.27.3-.4.43-.15.15-.28.29-.4.42-.13.13-.24.26-.35.39-.11.13-.2.26-.29.39-.09.13-.17.26-.23.38-.07.13-.12.26-.16.39-.04.13-.07.26-.09.39-.02.13-.03.26-.03.39 0 .15.02.3.05.45.03.15.08.3.14.45.06.15.14.3.23.44.09.14.2.28.32.41.12.13.26.25.42.36.16.11.33.21.52.29.19.08.39.15.61.19.22.04.45.07.69.07.76 0 1.5-.2 2.19-.61.68-.42 1.22-.98 1.59-1.66.37-.69.56-1.46.56-2.31 0-.04 0-.09-.01-.13-.01-.04-.01-.09-.02-.13-.01-.04-.02-.09-.04-.13-.02-.04-.04-.09-.06-.13-.18-1.2-.56-2.22-1.14-3.08-.58-.86-1.32-1.52-2.2-1.99-.44-.23-.9-.4-1.38-.51-.48-.11-.98-.16-1.48-.16-.92 0-1.78.16-2.58.48-.8.32-1.49.79-2.07 1.41-.58.62-1.03 1.36-1.33 2.21-.3.85-.45 1.77-.45 2.76 0 1.13.25 2.16.74 3.08.49.92 1.16 1.7 2 2.33.84.63 1.8 1.1 2.86 1.4.29.08.58.15.88.19.3.04.6.06.9.06.26 0 .52-.02.78-.05.26-.03.51-.08.75-.14.24-.06.48-.14.7-.22.23-.08.44-.18.65-.29.21-.11.4-.24.58-.38.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51.12-.18.22-.37.31-.57.09-.2.16-.4.21-.61.05-.21-.08-.42-.08-.63 0-.3-.04-.59-.11-.87-.07-.28-.18-.54-.31-.79-.13-.25-.29-.48-.48-.69-.19-.21-.4-.4-.64-.56-.24-.16-.49-.3-.76-.41-.27-.11-.55-.19-.84-.24-.29-.05-.58-.08-.88-.08-.26 0-.52.02-.78.05-.26.03-.51-.08-.75-.14-.24-.06-.48-.14-.7.22-.23-.08-.44.18-.65.29-.21-.11-.4-.24.58-.38-.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51-.12-.18-.22-.37-.31-.57-.09-.2-.16-.4-.21-.61-.05-.21-.08-.42-.08-.63 0-.32.05-.62.14-.91.09-.29.23-.56.4-.81.17-.25.38-.47.61-.67.23-.2.48-.38.75-.52.27-.14.56-.25.86-.33.3-.08.6-.14.92-.17.32-.03.63-.05.95-.05.78 0 1.5.19 2.16.56.66.37 1.2.9 1.62 1.57.42.67.63 1.45.63 2.34 0 .8-.19 1.54-.56 2.22-.37.68-.9 1.23-1.58 1.64-.68.41-1.44.61-2.28.61zM14.9 4.31c.02.09.04.18.04.28 0 .46-.16.88-.47 1.25-.31.37-.7.56-1.15.56-.09 0-.18-.01-.28-.04-.42-.11-.77-.32-1.05-.64-.28-.32-.42-.7-.42-1.15 0-.44.16-.84.48-1.21.32-.37.7-.56 1.15-.56.09 0 .18.01.28.04.1.02.19.05.28.09.1.04.18.08.26.14.08.06.15.12.21.19.06.07.11.14.16.22z"/>
                        </svg>
                    </div>
                    Log in with Apple
                  </button>
                </div>
                {/* Signup Link */}
                <div className="mt-6 text-center text-sm">
                  <p className="text-gray-600">Need an account?{' '}
                      <Link href="/auth/signup" className="text-[#10b981] font-medium hover:text-[#0e9c6f]">Sign up</Link>
                  </p>
                </div>
              </>
            )}

            {/* Message Display (shared) */}
            {message && (
              <div className={`
                mt-4 p-4 rounded-lg text-center font-medium
                ${
                  message.includes('Check') || message.includes('link has expired')
                    ? 'bg-blue-50 text-blue-800 border border-blue-200 text-base'
                    : message.includes('failed') || message.includes('Invalid')
                    ? 'bg-red-100 text-red-800 text-base'
                    : 'bg-gray-100 text-gray-700 text-base' // Default neutral
                }
              `}>
                <p>{message}</p>
                {message.includes('Check') && (
                  <p className="text-sm font-normal mt-1">Check spam folder, just in case!</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}