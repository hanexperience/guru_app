// /app/cookbook/edit/page.tsx

import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
// Import the shared form from the creator folder
import { RecipeEditForm } from '@/app/creator/recipes/edit/RecipeEditForm'; 

const LoadingFallback = () => (
  <div className="flex justify-center items-center h-screen">
    <Loader2 className="animate-spin text-emerald-500" size={32} />
  </div>
);

export default function UserEditRecipePage() {
  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
      <Suspense fallback={<LoadingFallback />}>
        {/* Pass the redirect path! 
            When a standard user hits "Save" or "Cancel", 
            they go back to their personal cookbook.
        */}
        <RecipeEditForm redirectPath="/cookbook/personal" />
      </Suspense>
    </div>
  );
}