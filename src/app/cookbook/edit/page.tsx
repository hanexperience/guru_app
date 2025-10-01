// /app/creator/cookbooks/edit/page.tsx

"use client";

import { useSearchParams } from 'next/navigation';
import CookbookEditorForm from "@/app/cookbook/components/CookbookEditorForm";
import { Suspense } from 'react';
import { Loader } from 'lucide-react';

function EditCookbookPageContent() {
    const searchParams = useSearchParams();
    const cookbookId = searchParams.get('id');

    if (!cookbookId) {
        return <div className="text-center p-8">Invalid cookbook ID. Please go back and try again.</div>;
    }

    return <CookbookEditorForm cookbookId={cookbookId} />;
}

export default function EditCookbookPage() {
  return (
    // The main layout is now handled by layout.tsx
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-6 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Edit Cookbook</h1>
        <p className="mt-1 text-md text-gray-500 dark:text-gray-400">
          Make changes to your cookbook and manage its recipes.
        </p>
      </div>
      <div className="mt-8">
        <Suspense fallback={<div className="flex justify-center p-8"><Loader className="animate-spin" /></div>}>
            <EditCookbookPageContent />
        </Suspense>
      </div>
    </div>
  );
}