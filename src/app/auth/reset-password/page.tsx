// app/auth/reset-password/page.tsx
import React, { Suspense } from 'react';
import ResetPasswordClientComponent from './ResetPasswordClientComponent';
import CustomLoader from '../../components/CustomLoader'; // Adjust path if needed

// Simplified Server Component - No async logic needed here
export default function ResetPasswordPage() {
  console.log("ResetPasswordPage (Server): Rendering client component.");
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <CustomLoader size={48} />
      </div>
    }>
      {/* Client component handles hash based on auth helper state */}
      <ResetPasswordClientComponent />
    </Suspense>
  );
}

