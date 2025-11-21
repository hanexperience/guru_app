// app/cookbook/edit/EditCookbookClient.tsx
"use client";

import React from 'react';
import { useSearchParams, useRouter } from 'next/navigation'; 
import CookbookEditorForm from "@/app/cookbook/components/CookbookEditorForm";
import { supabase } from '@/lib/supabaseClient'; 
import toast from 'react-hot-toast'; 

export default function EditCookbookClient() {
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