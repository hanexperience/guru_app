// /app/creator/cookbooks/edit/page.tsx

"use client";

import { useSearchParams } from 'next/navigation';
import CookbookEditorForm from "@/app/creator/components/CookbookEditorForm";
import { Suspense } from 'react';
import { Loader } from 'lucide-react';

// A wrapper component is needed because useSearchParams must be used inside a <Suspense> boundary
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-6 border-b border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900">Edit Cookbook</h1>
        <p className="mt-1 text-md text-gray-500">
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