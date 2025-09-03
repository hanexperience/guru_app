// /app/auth/callback/page.tsx
'use client';

// No need for useEffect, useRouter, or supabase here.
// The Supabase client will be initialized by the root layout.

export default function CallbackPage() {
  // This component's only purpose is to render a loading state
  // while the Supabase client automatically handles the session
  // from the URL hash or query parameters.
  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Please wait while we securely log you in...</p>
    </div>
  );
}