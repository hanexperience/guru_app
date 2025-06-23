'use client'

import { useState, useEffect } from 'react';
import AnimatedLogo from '@/components/AnimatedLogo';

// --- START: In-file Placeholders ---
// NOTE: These are placeholders to resolve environment errors. 
// In your project, you should remove these and use your actual imports from their respective files.

// Placeholder for Next.js useRouter hook.
const useRouter = () => ({
  replace: (path) => {
    console.log(`Navigating to: ${path}`);
    // In a real app, this would change the URL.
    // For this placeholder, we can simulate it with a hash change.
    window.location.hash = path; 
  }
});

// Placeholder for the Supabase client.
const supabase = {
  auth: {
    signUp: async ({ email, password }, { redirectTo }) => {
      console.log('Supabase.auth.signUp called with:', { email, password, redirectTo });
      // Simulate a successful response after a short delay
      await new Promise(res => setTimeout(res, 1000));
      return { error: null }; 
    }
  }
};

// Placeholder for Next.js Link component.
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
// --- END: In-file Placeholders ---


export default function SignUpPage() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    setMessage(null);
    setLoading(true);

    const redirectUrl = isMobileApp 
        ? 'com.covered.app://auth/callback'
        : `${window.location.origin}/auth/callback`;

    const { error } = await supabase.auth.signUp(
      { email, password },
      { redirectTo: redirectUrl }
    );

    setLoading(false);
    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Check your email for a confirmation link.');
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
        
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Start Your Journey</h2>

        <div className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input id="email" type="email" placeholder="Your email address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input id="password" type="password" placeholder="Create a password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          <button disabled={loading} onClick={handleSignUp} className="w-full py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition shadow-md font-medium mt-2 disabled:opacity-50">
            {loading ? 'Signing up…' : 'Create Account'}
          </button>
        </div>

        {message && <div className={`mt-4 p-3 rounded-lg text-sm ${message.includes('Check') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{message}</div>}

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-emerald-600 font-medium hover:text-emerald-700">Log in</Link>
          </p>
          <p className="mt-4 text-xs text-gray-500">First month free • No credit card required</p>
        </div>
      </div>
    </div>
  )
}
