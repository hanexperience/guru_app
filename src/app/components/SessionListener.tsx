'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation'; // Import usePathname
import { supabase } from '@/lib/supabaseClient';
import { User } from '@supabase/supabase-js';

export default function SessionListener() {
  const router = useRouter();
  const pathname = usePathname(); // Get the current page's path

  useEffect(() => {
    console.log('[SessionListener] mounted');

    const upsertUser = async (u: User) => {
      console.log('[SessionListener] upsertUser start →', u.id, u.email);
      await supabase
        .from('users')
        .upsert(
          { user_id: u.id, email: u.email },
          { onConflict: 'user_id' }
        );
    };

    // This handles the initial session check on page load.
    supabase.auth.getSession().then(({ data }) => {
      console.log('[SessionListener] getSession →', data);
      if (data.session?.user) {
        upsertUser(data.session.user);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('[SessionListener] onAuthStateChange →', event, session);

        if (event === 'SIGNED_IN' && session?.user) {
          upsertUser(session.user);
          
          // CHANGE: Only redirect if the user is on an auth page
          if (pathname.startsWith('/auth')) {
            console.log('[SessionListener] User is in auth flow. Redirecting to dashboard.');
            router.replace('/dashboard');
          }
        }

        if (event === 'SIGNED_OUT') {
          console.log('[SessionListener] User signed out. Redirecting to /auth/login.');
          router.replace('/auth/login');
        }
      }
    );

    return () => {
      console.log('[SessionListener] unsubscribing');
      subscription?.unsubscribe();
    };
  // CHANGE: Added pathname to the dependency array
  }, [router, pathname]); 

  return null;
}