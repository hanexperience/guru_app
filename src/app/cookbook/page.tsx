// /app/cookbook/page.tsx (Updated)

import React, { Suspense } from 'react';
import CookbookClient from './CookbookClient';
import CustomLoader from '../components/CustomLoader';

// This fallback will be shown while the client component and its dependencies load.
const LoadingFallback = () => (
  <div className="flex items-center justify-center h-screen">
    <CustomLoader className="mr-3" size={48} speed="fast" />
  </div>
);

export default function CookbookPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <CookbookClient />
    </Suspense>
  );
}