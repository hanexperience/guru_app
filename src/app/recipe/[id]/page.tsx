// /app/recipe/page.tsx (The folder is renamed)

import { Suspense } from 'react';
import RecipeClientPage from '../RecipeClientPage'; 
import CustomLoader from '@/app/components/CustomLoader';

// No params are passed in anymore
export default function RecipePage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-10"><CustomLoader size={48} speed="fast" /></div>}>
      {/* The RecipeClientPage will now be responsible 
        for finding the ID from the URL itself.
      */}
      <RecipeClientPage /> 
    </Suspense>
  );
}