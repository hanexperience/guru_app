// app/creator/cookbooks/new/page.tsx

"use client";

import CookbookEditorForm from "@/app/creator/components/CookbookEditorForm";

export default function NewCookbookPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-6 border-b border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900">Create New Cookbook</h1>
        <p className="mt-1 text-md text-gray-500">
          Fill in the details below to start your new collection.
        </p>
      </div>
      <div className="mt-8">
        {/* We render the form with no props, so it knows to be in "create" mode */}
        <CookbookEditorForm />
      </div>
    </div>
  );
}