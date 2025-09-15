// /app/auth/complete-profile/page.tsx (Corrected Version)

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider'; // 1. Import the hook
import toast from 'react-hot-toast';

export default function CompleteProfilePage() {
  const router = useRouter();
  const { session, supabase } = useSupabase(); // 2. Get the session directly from the context
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSetPassword = async (e: React.FormEvent) => {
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
    } else {
      toast.success('Profile complete! Redirecting...');
      // Use router.refresh() to ensure the server knows about the new session state
      router.refresh(); 
      router.replace('/smart_groceries');
    }
    setLoading(false);
  };

  // 3. The loading state is now very simple.
  // We just wait for the session object to be populated by the SupabaseProvider.
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg font-medium">Verifying your session...</p>
      </div>
    );
  }

  // 4. Once the session exists, we show the form.
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-center mb-2">Complete Your Account</h2>
        <p className="text-center text-gray-600 mb-6">
          Welcome! Please create a password to secure your account.
        </p>
        <form onSubmit={handleSetPassword} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700"
            >
              New Password
            </label>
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