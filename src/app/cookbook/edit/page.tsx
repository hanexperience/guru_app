// app/cookbook/edit/page.tsx
"use client";

import React from 'react';
import dynamic from 'next/dynamic';
import CustomLoader from '@/app/components/CustomLoader';

// 1. Dynamically import the client component with ssr: false
const EditCookbookClient = dynamic(
    () => import('./EditCookbookClient'), 
    { 
        ssr: false, // 🔴 This stops the build error 100%
        loading: () => <div className="flex justify-center p-8"><CustomLoader size={48} /></div>
    }
);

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
        {/* The dynamic import handles the Suspense/Loading automatically */}
        <EditCookbookClient />
      </div>
    </div>
  );
}