// app/auth/login/page.tsx
import React, { Suspense } from 'react';
import LoginClientComponent from './LoginClientComponent';
import CustomLoader from '../../components/CustomLoader'; // Assuming this path

// This will be the new Page component.
// It wraps our client component in Suspense.
export default function LoginPage() {
  return (
    <Suspense fallback={
      // Simple loader to show while the client component loads
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <CustomLoader size={48} />
      </div>
    }>
      <LoginClientComponent />
    </Suspense>
  );
}