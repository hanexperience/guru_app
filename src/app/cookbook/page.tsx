// /app/cookbook/page.tsx (Updated)

import React, { Suspense } from 'react';
import { Loader } from 'lucide-react';
import CookbookClient from './CookbookClient';

// This fallback will be shown while the client component and its dependencies load.
const LoadingFallback = () => (
  <div className="flex items-center justify-center h-screen">
    <Loader size={48} className="animate-spin text-emerald-500" />
  </div>
);

export default function CookbookPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <CookbookClient />
    </Suspense>
  );
}