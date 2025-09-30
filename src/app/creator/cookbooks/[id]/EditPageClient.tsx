// /app/creator/cookbooks/[id]/EditPageClient.tsx

"use client";

import CookbookEditorForm from "@/app/creator/components/CookbookEditorForm";

export default function EditPageClient({ cookbookId }: { cookbookId: string }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
       <div className="pb-6 border-b border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900">Edit Cookbook</h1>
        <p className="mt-1 text-md text-gray-500">
          Make changes to your cookbook and manage its recipes.
        </p>
      </div>
      <div className="mt-8">
        <CookbookEditorForm cookbookId={cookbookId} />
      </div>
    </div>
  );
}