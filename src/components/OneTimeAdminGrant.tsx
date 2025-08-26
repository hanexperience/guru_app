// components/OneTimeAdminGrant.tsx
'use client';

import { useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

/**
 * WARNING: This is a temporary tool for bootstrapping the first admin user.
 * It should be removed from your application after use.
 */
export default function OneTimeAdminGrant() {
  const supabase = createClientComponentClient();
  const [targetUserId, setTargetUserId] = useState('');
  const [feedback, setFeedback] = useState({ message: '', error: false });

  const handleSetAdminStatus = async () => {
    if (!targetUserId) {
      setFeedback({ message: 'Please enter a User UID.', error: true });
      return;
    }
    setFeedback({ message: 'Processing...', error: false });

    const { data, error } = await supabase.functions.invoke('set-admin-claim', {
      body: {
        user_id: targetUserId,
        is_admin: true
      }
    });

    if (error) {
      setFeedback({ message: `Error: ${error.message}`, error: true });
    } else {
      setFeedback({ message: `Success! User is now an admin. Please log out and log back in. You should now remove this component.`, error: false });
      setTargetUserId('');
    }
  };

  return (
    <div className="my-8 p-4 rounded-lg bg-yellow-900/50 border border-yellow-700 text-white max-w-md mx-auto">
      <h3 className="text-lg font-bold text-yellow-300">⚠️ One-Time Admin Grant Tool</h3>
      <p className="text-sm text-yellow-400 mt-1 mb-4">
        Use this form to grant the first admin role. Remove this component from your code after use.
      </p>
      <div className="space-y-4">
        <input
          type="text"
          value={targetUserId}
          onChange={(e) => setTargetUserId(e.target.value)}
          placeholder="Paste your User UID here"
          className="w-full p-2 border rounded-md bg-gray-800 border-gray-600"
        />
        <button
          onClick={handleSetAdminStatus}
          className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md font-semibold"
        >
          Make Admin
        </button>
        {feedback.message && (
          <p className={`mt-2 text-sm text-center ${feedback.error ? 'text-red-400' : 'text-green-400'}`}>
            {feedback.message}
          </p>
        )}
      </div>
    </div>
  );
}
