'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
// 1. Correctly import the single, shared Supabase client
import { supabase } from '@/lib/supabaseClient'; 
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

export default function SignUpPage() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  // 2. We no longer create the client here; it's imported directly.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setLoading(true);
    setMessage(null);

    // 3. Social login must also redirect to the callback page
    const redirectUrl = isMobileApp 
        ? 'com.covered.app://auth/callback' 
        : `${window.location.origin}/auth/callback`;

    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: redirectUrl,
      },
    });
  };


const handleSignUp = async () => {
    setMessage(null);
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Change this to point directly to the dashboard
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setLoading(false);
    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Check your email for a confirmation link.');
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
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-6">
            Start Your Journey
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input id="email" type="email" placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input id="password" type="password" placeholder="Create a password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <button disabled={loading} onClick={handleSignUp} className="w-full py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition shadow-md font-medium mt-2 disabled:opacity-50">
              {loading ? 'Signing up…' : 'Create Account'}
            </button>
          </div>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-300" /></div>
            <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or</span></div>
          </div>

          <div className="space-y-3">
            <button onClick={() => handleSocialLogin('google')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">Sign up with Google</button>
            <button onClick={() => handleSocialLogin('facebook')} className="w-full flex items-center justify-center gap-3 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">Sign up with Facebook</button>
          </div>

          {message && <div className={`mt-4 p-3 rounded-lg text-sm text-center ${message.includes('Check') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{message}</div>}

          <div className="mt-6 text-center text-sm">
            <p className="text-gray-600">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-emerald-600 font-medium hover:text-emerald-700">Log in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}