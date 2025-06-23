'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient'; // Ensure this path is correct for your project
import AnimatedLogo from '@/components/AnimatedLogo';

const Link = ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>;


// Placeholder for your useIsMobileApp hook.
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

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
  }, [router]);

  const handleLogin = async () => {
    setMessage(null);
    setLoading(true);

    try {
      if (loginMethod === 'password') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace('/dashboard');
      } else {
        const redirectUrl = isMobileApp 
            ? 'com.covered.app://auth/callback'
            : `${window.location.origin}/auth/callback`;

        const { error } = await supabase.auth.signInWithOtp(
          { email },
          { redirectTo: redirectUrl }
        );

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
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <div className="mb-8 text-center">
        <h1 className="text-5xl font-bold">
          <span className="text-gray-800">Get </span>
          <span className="text-emerald-500">Covered</span>
        </h1>
        <p className="text-gray-600 mt-2">
          Save money <span className="text-emerald-500 font-medium">to enrich</span> your life.
        </p>
      </div>
      
      <div className="p-8 bg-white rounded-2xl shadow-lg w-full max-w-md border border-gray-100">
        <div className="flex items-center justify-center mb-6">
          <div className="w-48 h-48"><AnimatedLogo /></div>
        </div>
        
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Welcome Back</h2>
        <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setLoginMethod('password')} className={`flex-1 px-4 py-2 rounded-md transition-all ${ loginMethod === 'password' ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-600'}`}>Password</button>
          <button onClick={() => setLoginMethod('magic')} className={`flex-1 px-4 py-2 rounded-md transition-all ${ loginMethod === 'magic' ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-600'}`}>Magic Link</button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input id="email" type="email" placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {loginMethod === 'password' && (
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input id="password" type="password" placeholder="Your password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          )}
          <button disabled={loading} onClick={handleLogin} className="w-full py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition shadow-md font-medium disabled:opacity-50">
            {loading ? 'Logging in…' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log in'}
          </button>
        </div>
        {message && <div className={`mt-4 p-3 rounded-lg text-sm ${message.includes('Check') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{message}</div>}
        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Need an account?{' '}
            <Link href="/auth/signup" className="text-emerald-600 font-medium hover:text-emerald-700">Sign up</Link>
          </p>
          <p className="mt-4 text-xs text-gray-500">First month free • No credit card required</p>
        </div>
      </div>
    </div>
  )
}
