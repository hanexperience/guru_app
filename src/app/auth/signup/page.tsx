// app/auth/signup/page.tsx
import React, { Suspense } from 'react';
import SignupClientComponent from './SignupClientComponent';
import CustomLoader from '../../components/CustomLoader';

export default function SignupPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <CustomLoader size={48} />
      </div>
    }>
      <SignupClientComponent />
    </Suspense>
  );
}