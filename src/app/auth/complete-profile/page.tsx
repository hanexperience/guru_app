'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function CompleteProfilePage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);

  // --- THIS IS THE CORRECTED CODE BLOCK ---
  useEffect(() => {
    console.log('--- DEBUG: CompleteProfilePage has mounted. ---');
    console.log('--- DEBUG: Current URL hash:', window.location.hash);

    // Add a debugger statement. Your browser's DevTools MUST be open for this to work.
    // The code will pause execution on this line.
    debugger;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // This will log EVERY auth event that the Supabase client fires.
      console.log(`--- DEBUG: Supabase auth event: ${event} ---`, { session });

      if (event === 'INITIAL_SESSION' && session?.user) {
        console.log('[DEBUG] Initial session found from existing cookie, setting user.');
        setUser(session.user);
      } else if (event === 'SIGNED_IN' && session?.user) {
        console.log('[DEBUG] SIGNED_IN event received from URL token, setting user.');
        setUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        console.log('[DEBUG] SIGNED_OUT event received, redirecting to login.');
        router.replace('/auth/login');
      }
    });

    // Also check the session once right away.
    supabase.auth.getSession().then(({ data: { session } }) => {
        console.log('--- DEBUG: Initial getSession() result ---', { session });
        if (!session && !window.location.hash.includes('access_token')) {
            console.log('[DEBUG] No session and no token in URL, redirecting.');
            router.replace('/auth/login');
        }
    });

    return () => {
      console.log('--- DEBUG: Unsubscribing from auth state changes. ---');
      subscription.unsubscribe();
    };
  }, [router]);
  
  const handleSetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      toast.error(error.message);
      setLoading(false);
    } else {
      toast.success('Password set successfully! Redirecting...');
      router.replace('/dashboard');
    }
  };
  
  if (!user) {
    return (
        <div className="min-h-screen flex items-center justify-center">
            <p>Verifying your session...</p>
        </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-center mb-2">Complete Your Account</h2>
        <p className="text-center text-gray-600 mb-6">Welcome! Please create a password to secure your account.</p>
        <form onSubmit={handleSetPassword} className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">New Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              placeholder="Enter a secure password"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save and Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}