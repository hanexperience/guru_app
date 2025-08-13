// app/auth/callback/page.tsx
import { Suspense } from 'react';
import CallbackClient from './CallbackClient';

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <CallbackClient />
    </Suspense>
  );
}