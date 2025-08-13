'use client'
export const dynamic = 'force-static';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import AnimatedLogo from '@/components/AnimatedLogo';
import Link from 'next/link';

// A helper hook to check if running in a mobile app context
const useIsMobileApp = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkDevice = () => setIsMobile(window.innerWidth < 768);
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);
  return isMobile;
};

export default function LoginPage() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState('password');
  const supabase = createSupabaseBrowserClient();
  
const handleSocialLogin = async (provider) => {
  setLoading(true);
  setMessage(null);

  // Dynamically set the redirect URL based on the environment
  const redirectUrl = isMobileApp 
      ? 'com.covered.app://auth/callback' // This is the deep link for your app
      : `${window.location.origin}/auth/callback`; // This is for the web

  await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: redirectUrl, // This correctly sends the right URL based on the platform
    },
  });
};
const handleLogin = async () => {
    setMessage(null);
    setLoading(true);

    const redirectUrl = isMobileApp 
        ? 'com.covered.app://auth/callback'
        : `${window.location.origin}/auth/callback`;

    try {
        if (loginMethod === 'password') {
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            router.replace('/dashboard');
        } else { // Magic Link
            const { error } = await supabase.auth.signInWithOtp({ 
                email,
                options: {
                    emailRedirectTo: redirectUrl, // Use the dynamic URL here
                }
            });
            if (error) throw error;
            setMessage('Check your email for the magic link.');
        }
    } catch (err) {
        setMessage(err.message || 'Login failed. Please try again.');
    } finally {
        setLoading(false);
    }
};

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl flex rounded-2xl shadow-2xl overflow-hidden bg-white">
        
        {/* LEFT (BRANDING) PANEL */}
        <div className="hidden md:flex flex-col items-center justify-center w-1/2 bg-gradient-to-br from-emerald-500 to-green-600 text-white p-12">
          <div className="w-40 h-40 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-4xl font-bold">
            Get <span className="text-emerald-200">Covered</span>
          </h1>
          <p className="mt-2 text-emerald-100 text-center">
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
            <button onClick={() => setLoginMethod('password')} className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${ loginMethod === 'password' ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-600'}`}>Password</button>
            <button onClick={() => setLoginMethod('magic')} className={`flex-1 px-4 py-2 rounded-md transition-all text-sm font-medium ${ loginMethod === 'magic' ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-600'}`}>Magic Link</button>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input id="email" type="email" placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            
            {loginMethod === 'password' && (
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input id="password" type="password" placeholder="Your password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            )}

            <button disabled={loading} onClick={handleLogin} className="w-full py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition shadow-md font-medium mt-2 disabled:opacity-50">
              {loading ? 'Logging in…' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log in'}
            </button>
          </div>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
            <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or</span></div>
          </div>

          <div className="space-y-3">
            <button onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">Log in with Google</button>
            <button onClick={() => handleSocialLogin('facebook')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">Log in with Facebook</button>
          </div>

          {message && <div className={`mt-4 p-3 rounded-lg text-sm text-center ${message.includes('Check') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{message}</div>}

          <div className="mt-6 text-center text-sm">
            <p className="text-gray-600">
              Need an account?{' '}
              <Link href="/auth/signup" className="text-emerald-600 font-medium hover:text-emerald-700">Sign up</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}