// /app/creator/cookbooks/edit/page.tsx

"use client";

import { useSearchParams, useRouter } from 'next/navigation'; // Import useRouter
import CookbookEditorForm from "@/app/creator//cookbooks/components/CookbookEditorForm";
import { Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient'; // Import supabase
import toast from 'react-hot-toast'; // Import toast
import CustomLoader from '../../../components/CustomLoader';

function EditCookbookPageContent() {
    const searchParams = useSearchParams();
    const router = useRouter(); // Initialize router
    const cookbookId = searchParams.get('id');

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to permanently delete this cookbook?")) {
            const toastId = toast.loading("Deleting cookbook...");
            const { error } = await supabase.from('cookbooks').delete().eq('id', id);

            if (error) {
                toast.error(`Error: ${error.message}`, { id: toastId });
            } else {
                toast.success("Cookbook deleted.", { id: toastId });
                router.push('/creator'); // Navigate back to the main cookbook page
            }
        }
    };

    if (!cookbookId) {
        return <div className="text-center p-8">Invalid cookbook ID.</div>;
    }

    // Pass the new handleDelete function as the onDelete prop
    return <CookbookEditorForm cookbookId={cookbookId} onDelete={handleDelete} />;
}

export default function EditCookbookPage() {
  return (
    // The main layout is now handled by layout.tsx
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-6 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">Edit Cookbook</h1>
        <p className="mt-1 text-md text-gray-500 dark:text-gray-400">
          Make changes to your cookbook and manage its recipes.
        </p>
      </div>
      <div className="mt-8">
        <Suspense fallback={<div className="flex justify-center p-8"><CustomLoader className="mr-3" size={48} speed="fast" /></div>}>
            <EditCookbookPageContent />
        </Suspense>
      </div>
    </div>
  );
}