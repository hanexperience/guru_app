// /app/creator/recipes/edit/page.tsx

import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { RecipeEditForm } from './RecipeEditForm'; // We will create this next

// This component shows a loading spinner while we read the URL parameters
const LoadingFallback = () => (
  <div className="flex justify-center items-center h-screen">
    <Loader2 className="animate-spin text-emerald-500" size={32} />
  </div>
);

// This is the main server component for the page.
// It wraps our client component in <Suspense> to allow it to read the URL.
export default function EditRecipePage() {
  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
      <Suspense fallback={<LoadingFallback />}>
        <RecipeEditForm />
      </Suspense>
    </div>
  );
}