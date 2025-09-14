// app/supabase-provider.tsx (Final Corrected Version)
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { SupabaseClient, Session, SupabaseClientOptions } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import { CapacitorStorageAdapter } from '@/lib/CapacitorStorageAdapter';

type SupabaseContext = {
  supabase: SupabaseClient;
  session: Session | null;
};

export const Context = createContext<SupabaseContext | undefined>(undefined);

export default function SupabaseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const router = useRouter(); // We keep useRouter for potential future use

  const [supabase] = useState(() => {
    const authOptions: SupabaseClientOptions<"public">["auth"] = {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    };

    if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform()) {
      authOptions.storage = CapacitorStorageAdapter;
    }
    
    return createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: authOptions }
    );
  });

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // The only job of this listener is to update our client-side session state.
      setSession(session);
      
      // --- THIS LINE IS NOW REMOVED ---
      // router.refresh(); 
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]); // We can remove router from the dependency array

  return <Context.Provider value={{ supabase, session }}>{children}</Context.Provider>;
}

// Custom hook to easily access the Supabase client and session
export const useSupabase = () => {
  const context = useContext(Context);
  if (context === undefined) {
    throw new Error('useSupabase must be used inside SupabaseProvider');
  }
  return context;
};