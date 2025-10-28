// app/auth/login/LoginClientComponent.tsx

'use client'
// 🎨 REMOVED: The 'export const dynamic = 'force-static';' line
// This line was conflicting with useSearchParams() and causing the build to fail.

import React, { useState, useEffect, FormEvent } from 'react'; // 🎨 Added React
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import AnimatedLogo from '@/components/AnimatedLogo';
import Link from 'next/link';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { AuthError } from '@supabase/supabase-js';
import GradientText from '../../components/GradientText';

type Provider = 'google' | 'facebook' | 'apple';

// 🎨 Renamed component
export default function LoginClientComponent() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState('password');
  
  const searchParams = useSearchParams();

  // This hook is why we need <Suspense>
  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'invalid_link') {
      setMessage("That verification link has expired. Please log in with your email and password.");
    }
  }, [searchParams]);

  const handleSocialLogin = async (provider: Provider) => {
    setLoading(true);
    setMessage(null);

    const redirectUrl = isMobileApp
        ? 'com.covered.app://auth/callback'
        : `${window.location.origin}/auth/callback`;
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: redirectUrl,
      },
    });
    // Note: No setLoading(false) here as the page redirects
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); // Prevent page reload on form submission

    setMessage(null);
    setLoading(true);

    const redirectUrl = isMobileApp
        ? 'com.covered.app://auth/callback'
        : `${window.location.origin}/auth/callback`;

    try {
        if (loginMethod === 'password') {
            const { data: loginData, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;

            // **** NEW LOGIC: Check onboarding status before redirecting ****
            if (loginData.user) {
                const { data: userData, error: userError } = await supabase
                    .from('users')
                    .select('onboarding_complete')
                    .eq('user_id', loginData.user.id)
                    .single();
                
                // If error fetching profile, send to onboarding as a safe fallback
                if (userError && userError.code !== 'PGRST116') { // PGRST116 = no rows found, which is fine
                    console.error("Error fetching user profile:", userError);
                    router.replace('/grocery-onboarding');
                    return;
                }

                if (userData && userData.onboarding_complete) {
                    // User is onboarded, go to the app
                    console.log("Password login successful. User is onboarded. Redirecting to /smart_groceries");
                    router.replace('/smart_groceries');
                } else {
                    // User is NOT onboarded (or profile doesn't exist yet), go to onboarding
                    console.log("Password login successful. User NOT onboarded. Redirecting to /grocery-onboarding");
                    router.replace('/grocery-onboarding');
                }
            } else {
                // This shouldn't happen if login was successful, but as a fallback:
                console.log("Password login successful but no user data returned. Redirecting to /");
                router.replace('/'); // Fallback to root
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
        }
    } catch (err) {
        const authError = err as AuthError;
        setMessage(authError.message || 'Login failed. Please try again.');
    } finally {
        // Only set loading false if it wasn't a successful password login (which redirects)
        if (loginMethod !== 'password' || message) {
            setLoading(false);
        }
    }
  };

  return (
    <React.Fragment>
      {/* --- MOBILE LAYOUT (No Changes) --- */}
      <div
        className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col md:hidden"
      >
        {/* Top section with logo and branding */}
        <div className="flex flex-col items-center justify-center px-6 pt-10 pb-6">
           <div className="w-40 h-40 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Get
            <span className="text-[#10b981]"> <GradientText> Covered</GradientText></span>

          </h1>
          <p className="text-[#e6f8f2] text-center text-lg">
            Save money to enrich your life.
          </p>
        </div>

        {/* Bottom form section */}
        <div className="bg-white rounded-t-3xl px-6 py-8 min-h-[60vh]">
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
            Welcome Back
          </h2>
          <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setLoginMethod('password')}
              className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${
                loginMethod === 'password'
                  ? 'bg-[#24de75] text-white shadow-md'
                  : 'text-gray-600'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('magic')}
              className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${
                loginMethod === 'magic'
                  ? 'bg-[#24de75] text-white shadow-md'
                  : 'text-gray-600'
              }`}
            >
              Magic Link
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent text-base"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {loginMethod === 'password' && (
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#24de75] focus:border-transparent text-base"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#24de75] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Logging in...' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log In'}
            </button>

            {message && (
              <div className={`
                mt-4 p-4 rounded-xl text-center font-medium
                ${
                  message.includes('Check')
                    ? 'bg-[#e6f8f2] text-[#0e9c6f] border border-[#2fd29c] text-base'
                    : 'bg-red-50 text-red-800 border border-red-200 text-base'
                }
              `}>
                <p>{message}</p>
                {message.includes('Check') && (
                  <p className="text-sm font-normal mt-1">Check spam, just in case!</p>
                )}
              </div>
            )}
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500 font-medium">Or continue with</span>
            </div>
          </div>


          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleSocialLogin('google')}
              className="w-full flex items-center justify-center gap-3 py-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition text-base font-medium"
            >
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
            <button
              type="button"
              onClick={() => handleSocialLogin('facebook')}
              className="w-full flex items-center justify-center gap-3 py-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition text-base font-medium"
            >
              <div className="w-5 h-5 bg-[#1877f2] rounded-full flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-3 h-3 fill-white">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </div>
              Continue with Facebook
            </button>
          </div>

          <div className="mt-8 text-center">
            <p className="text-gray-600 text-base">
              Don't have an account?{' '}
              <Link
                href="/auth/signup"
                className="text-[#10b981] font-semibold hover:text-[#0e9c6f]"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
      
      {/* --- DESKTOP LAYOUT (No Changes) --- */}
      <div className="min-h-screen bg-gray-50 hidden md:flex items-center justify-center p-4">
        <div className="w-full max-w-4xl flex rounded-2xl shadow-2xl overflow-hidden bg-white">

          {/* LEFT (BRANDING) PANEL */}
          <div
            className="hidden md:flex flex-col items-center justify-center w-1/2 bg-gradient-to-br from-[#ff332b] to-[#f1b341] text-white p-12"
          >
            <div className="w-48 h-48 mb-2">
              <AnimatedLogo />
            </div>
            <h1 className="text-4xl font-bold">
              Get
              <span className="text-[#10b981]"> <GradientText> Covered</GradientText></span>
            </h1>
            <p className="mt-2 text-[#e6f8f2] text-center">
              Save money to enrich your life.
            </p>
          </div>

          {/* RIGHT (FORM) PANEL */}
          <div className="w-full md:w-1/2 p-6 sm:p-8">
            <div className="md:hidden flex justify-center mb-4">
              <div className="w-24 h-24"><AnimatedLogo /></div>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-4">
              Welcome Back
            </h2>

            <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
              <button
                  type="button"
                  onClick={() => setLoginMethod('password')}
                  className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${ loginMethod === 'password' ? 'bg-[#24de75] text-white shadow-md' : 'text-gray-600'}`}
              >
                  Password
              </button>
              <button
                  type="button"
                  onClick={() => setLoginMethod('magic')}
                  className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${ loginMethod === 'magic' ? 'bg-[#24de75] text-white shadow-md' : 'text-gray-600'}`}
              >
                  Magic Link
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="email-desktop" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input id="email-desktop" type="email" placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>

                {loginMethod === 'password' && (
                  <div>
                    <label htmlFor="password-desktop" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input id="password-desktop" type="password" placeholder="Your password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium mt-2 disabled:opacity-50"
                >
                  {loading ? 'Logging in…' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log in'}
                </button>

                {message && (
                  <div className={`
                    mt-4 p-4 rounded-lg text-center font-medium
                    ${
                      message.includes('Check')
                        ? 'bg-[#e6f8f2] text-[#0e9c6f] border border-[#2fd29c] text-base'
                        : 'bg-red-100 text-red-800 text-base'
                    }
                  `}>
                    <p>{message}</p>
                    {message.includes('Check') && (
                      <p className="text-sm font-normal mt-1">Check spam, just in case!</p>
                    )}
                  </div>
                )}
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
              <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or</span></div>
            </div>
            
            <div className="space-y-3">
              <button type="button" onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">Log in with Google</button>
              <button type="button" onClick={() => handleSocialLogin('facebook')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">Log in with Facebook</button>
            </div>

            <div className="mt-6 text-center text-sm">
              <p className="text-gray-600">
                Need an account?{' '}
                <Link
                  href="/auth/signup"
                  className="text-[#10b981] font-medium hover:text-[#0e9c6f]"
                >
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );
}