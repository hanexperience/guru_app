import { useState, useEffect } from 'react';
import { Rocket, Send, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import type { User } from '@supabase/supabase-js';

export default function WeAreExpanding() {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  
  // --- ADD THIS STATE FOR DEBUGGING ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // --- ADD THIS USEEFFECT TO CHECK AUTH ON LOAD ---
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
    };
    checkUser();
  }, []);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback({ message: '', type: '' });

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      setFeedback({ message: 'You must be logged in to make a request.', type: 'error' });
      setLoading(false);
      return;
    }

    if (!inputValue.trim()) {
      setFeedback({ message: 'Please enter a suburb.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/request-suburb`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ suburb_name: inputValue }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "An unknown error occurred." }));
        throw new Error(errorData.error);
      }

      setFeedback({ message: 'Thanks for your suggestion!', type: 'success' });
      setInputValue('');

    } catch (error: any) {
      setFeedback({ message: error.message || 'Something went wrong. Please try again.', type: 'error' });
      console.error("Function call error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
     
      <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Rocket className="w-5 h-5 text-purple-500" />
        We're Growing!
      </h3>
      <p className="text-sm text-gray-600 mb-4">
        Let us know where to go next!
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Enter your suburb or postcode"
          className="flex-grow p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-400 focus:border-transparent transition"
          disabled={loading}
        />
        <button
          type="submit"
          className="bg-purple-600 text-white font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-purple-700 transition-colors disabled:bg-purple-400"
          disabled={loading}
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
          <span>{loading ? 'Submitting...' : 'Request'}</span>
        </button>
      </form>

      {feedback.message && (
        <p className={`mt-3 text-sm font-medium ${feedback.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
          {feedback.message}
        </p>
      )}
    </div>
  );
}