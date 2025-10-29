// app/auth/login/LoginClientComponent.tsx

'use client'

import React, { useState, useEffect, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import AnimatedLogo from '@/components/AnimatedLogo';
import Link from 'next/link';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { AuthError } from '@supabase/supabase-js';
import GradientText from '../../components/GradientText'; // Ensure this path is correct

type Provider = 'google' | 'facebook' | 'apple';

export default function LoginClientComponent() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState('password');
  // --- NEW STATE: Track if user is in password reset mode ---
  const [isResetMode, setIsResetMode] = useState(false);

  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'invalid_link') {
      setMessage("That verification link has expired or is invalid. Please log in with your email and password.");
    }
  }, [searchParams]);

  const handleSocialLogin = async (provider: Provider) => {
    setLoading(true);
    setMessage(null);

    const redirectUrl = isMobileApp
        ? 'com.covered.app://auth/callback'
        : `${window.location.origin}/auth/callback`;
    try {
        await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: redirectUrl,
            },
        });
        // Redirect happens externally
    } catch (err) {
        console.error("Social login error:", err);
        setMessage("Could not start social login. Please try again.");
        setLoading(false);
    }
  };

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
                    return;
                }

                if (userData?.onboarding_complete) {
                    router.replace('/smart_groceries');
                } else {
                    router.replace('/grocery-onboarding');
                }
                 return;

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
            setLoading(false);
        }
    } catch (err) {
        const authError = err as AuthError;
        console.error("Login error:", err);
        setMessage(authError.message || 'Login failed. Please try again.');
        setLoading(false);
    }
  };

  // --- NEW FUNCTION: Handle password reset request ---
  const handlePasswordReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);

    // Default redirect URL for password reset links (Supabase handles this page)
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
          <p className="text-[#e6f8f2] text-center text-lg">Save money to enrich your life.</p>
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
                    {/* --- ADDED: Forgot password link --- */}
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
              {/* Divider and Social Buttons (unchanged, commented out as before) */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
                <div className="relative flex justify-center text-sm"><span className="px-4 bg-white text-gray-500 font-medium">Or continue with</span></div>
              </div>
              {/* Social Buttons */}
             {/*} <div className="space-y-3"> ... </div> */}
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
            <p className="mt-2 text-[#e6f8f2] text-center">Save money to enrich your life.</p>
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
                    Save money to enrich your life.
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
                       {/* --- ADDED: Forgot password link --- */}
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
                {/* Divider and Social Buttons (unchanged, commented out as before) */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
                  <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or</span></div>
                </div>
                {/* Social Buttons */}
                {/*}<div className="space-y-3"> ... </div>*/}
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
