// app/auth/reset-password/ResetPasswordClientComponent.tsx
'use client'

import React, { useState, useEffect, FormEvent, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, useSupabaseClient } from '@supabase/auth-helpers-react';
import AnimatedLogo from '@/components/AnimatedLogo'; // Adjust path if needed
import { AuthError } from '@supabase/supabase-js';
import GradientText from '../../components/GradientText'; // Adjust path if needed

export default function ResetPasswordClientComponent() {
  const router = useRouter();
  const session = useSession(); // Session state from Auth Helpers Context
  const supabase = useSupabaseClient(); // Client from Auth Helpers Context
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true); // Start loading
  const [isRecoveryVerified, setIsRecoveryVerified] = useState(false); // State to confirm recovery context

  // Ref to ensure hash check only happens once effectively
  const hasCheckedHash = useRef(false);

  useEffect(() => {
    console.log("ResetPasswordClientComponent: useEffect triggered. Session:", session);

    // Only proceed if we haven't successfully verified the hash before
    if (hasCheckedHash.current) {
        console.log("ResetPasswordClientComponent: Hash already checked.");
        // If loading is still true but session exists now, stop loading (might be normal session)
        if (loading && session) setLoading(false);
        return;
    }

    const hash = window.location.hash;
    console.log("ResetPasswordClientComponent: Checking URL hash:", hash);

    if (session && hash.includes('type=recovery')) {
      // SUCCESS CASE: Auth helpers provided a session AND the hash confirms recovery
      console.log("✅ ResetPasswordClientComponent: Valid recovery session confirmed.");
      setMessage("Enter your new password.");
      setIsRecoveryVerified(true);
      setLoading(false);
      hasCheckedHash.current = true; // Mark as checked
    } else if (hash.includes('access_token')) {
       // Hash has token, but session might not be ready yet OR it's not recovery type
       console.log("ResetPasswordClientComponent: Token found in hash, waiting for session or evaluating...");
       if (session && !hash.includes('type=recovery')) {
           // Session exists but hash isn't recovery type
           console.warn("ResetPasswordClientComponent: Session exists, but hash is not type=recovery.");
           setMessage('Invalid password reset link (incorrect type). Please request a new one.');
           setIsRecoveryVerified(false);
           setLoading(false);
           hasCheckedHash.current = true; // Mark as checked
       } else if (!session) {
           // Still no session from auth helpers, set a timeout as fallback
           console.log("ResetPasswordClientComponent: Setting timeout to check for session...");
           const timer = setTimeout(() => {
               // Re-check session inside timeout, ONLY if hash hasn't been successfully processed
               if (!hasCheckedHash.current) {
                   console.warn("ResetPasswordClientComponent: Timeout reached. Auth Helper likely failed to process hash.");
                   setMessage('Invalid or expired password reset link. Please request a new one.');
                   setIsRecoveryVerified(false);
                   setLoading(false);
                   hasCheckedHash.current = true; // Mark as checked after timeout
               }
           }, 2000); // Wait 2 seconds
           // No cleanup needed here as we mark checked inside
       }
    }
     else {
      // No session and no token in hash
      console.warn("ResetPasswordClientComponent: No session and no recovery token found in hash.");
      setMessage('Invalid password reset link. Please request a new link via the "Forgot Password" option.');
      setIsRecoveryVerified(false);
      setLoading(false);
      hasCheckedHash.current = true; // Mark as checked
    }

  // Dependency: Only run when the session object *might* have changed
  }, [session, loading]); // Added loading to deps to re-evaluate if timeout occurs while still loading

  const handlePasswordUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null); // Clear previous messages

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
        setMessage('Password must be at least 6 characters long.');
        return;
    }
    // Check our verified state
    if (!isRecoveryVerified) {
      setMessage('Your session could not be verified for password reset. Please request a new link.');
      return;
    }

    setLoading(true);

    try {
      // updateUser works because the auth helpers established the temporary session
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setMessage('Password updated successfully! Redirecting to login...');
      await supabase.auth.signOut(); // Sign out to clear recovery session
      setTimeout(() => {
        router.push('/auth/login');
      }, 3000);

    } catch (err) {
      const authError = err as AuthError;
      console.error("Password update error:", err);
      setMessage(authError.message || 'Failed to update password. Please try again.');
      setLoading(false); // Only set loading false on error
    }
  };

  // --- UI Remains the same ---
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 sm:p-8">
        {/* Branding */}
        <div className="flex flex-col items-center justify-center pb-6">
          <div className="w-24 h-24 mb-4"><AnimatedLogo /></div>
          <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
            Set New Password
          </h1>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-6">
            <p className="text-gray-600 animate-pulse">Verifying reset link...</p>
          </div>
        )}

        {/* Form State (Show if not loading AND recovery was verified) */}
        {!loading && isRecoveryVerified && (
          <form onSubmit={handlePasswordUpdate} className="space-y-4">
             <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <input
                id="password"
                type="password"
                required
                placeholder="Enter your new password"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
              <p className="text-xs text-gray-500 mt-1">Must be at least 6 characters.</p>
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                required
                placeholder="Confirm your new password"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#24de75]"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading || password.length < 6 || password !== confirmPassword}
              className="w-full py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        {/* Message Display (handles errors, success, and info) */}
        {!loading && message && ( // Only show messages when not loading (except initial prompt)
           <div className={`
            mt-4 p-4 rounded-lg text-center font-medium
            ${
              message.includes('successfully')
                ? 'bg-green-50 text-green-800 border border-green-200 text-base'
              : message.includes('Invalid') || message.includes('failed') || message.includes('match') || message.includes('least 6')
                ? 'bg-red-100 text-red-800 text-base'
              : 'bg-blue-50 text-blue-800 border border-blue-200 text-base' // For "Enter new password"
            }
          `}>
            <p>{message}</p>
          </div>
        )}
      </div>
    </div>
  );
}

