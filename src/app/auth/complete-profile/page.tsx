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
    // onAuthStateChange is the recommended way to handle auth state.
    // It creates a listener that fires whenever the user signs in or out.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        // When the invite token is processed, a SIGNED_IN event fires
        // and this block will run, setting the user and showing the form.
        setUser(session.user);
      } else {
        // If the auth state ever becomes "no user" (e.g., invalid token, sign out),
        // we redirect to the login page.
        router.replace('/auth/login');
      }
    });

    // The cleanup function unsubscribes from the listener when the component unmounts.
    return () => {
      subscription.unsubscribe();
    };
  }, [router]);
  // --- END OF CORRECTION ---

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