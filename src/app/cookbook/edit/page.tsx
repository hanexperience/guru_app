"use client";

import { useSearchParams, useRouter } from 'next/navigation'; 
import CookbookEditorForm from "@/app/cookbook/components/CookbookEditorForm";
import { supabase } from '@/lib/supabaseClient'; 
import toast from 'react-hot-toast'; 
import CustomLoader from '@/app/components/CustomLoader'; 
import { Suspense } from 'react';

// 1. FORCE DYNAMIC
export const dynamic = "force-dynamic";

function EditCookbookContent() {
    const searchParams = useSearchParams();
    const router = useRouter(); 
    const cookbookId = searchParams.get('id');

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to permanently delete this cookbook?")) {
            const toastId = toast.loading("Deleting cookbook...");
            const { error } = await supabase.from('cookbooks').delete().eq('id', id);

            if (error) {
                toast.error(`Error: ${error.message}`, { id: toastId });
            } else {
                toast.success("Cookbook deleted.", { id: toastId });
                router.push('/cookbook'); 
            }
        }
    };

    if (!cookbookId) {
        return <div className="text-center p-8">Invalid cookbook ID.</div>;
    }

    return <CookbookEditorForm cookbookId={cookbookId} onDelete={handleDelete} />;
}

// 2. STANDARD EXPORT
export default function EditCookbookPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-6 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Edit Cookbook</h1>
        <p className="mt-1 text-md text-gray-500 dark:text-gray-400">
          Make changes to your cookbook and manage its recipes.
        </p>
      </div>
      <div className="mt-8">
        <Suspense fallback={<div className="flex justify-center p-8"><CustomLoader size={48} /></div>}>
            <EditCookbookContent />
        </Suspense>
      </div>
    </div>
  );
}