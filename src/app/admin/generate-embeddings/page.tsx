// app/admin/generate-embeddings/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient'; // Make sure this path is correct
import { Loader } from 'lucide-react';

export default function GenerateEmbeddingsPage() {
  // State to manage the UI
  const [isLoading, setIsLoading] = useState(false);
  const [responseMessage, setResponseMessage] = useState('');
  const [remainingCount, setRemainingCount] = useState<number | null>(null);
  const [error, setError] = useState('');

  // Function to check how many products still need embeddings
  const checkProgress = useCallback(async () => {
    setResponseMessage('Checking remaining products...');
    const { count, error } = await supabase
      .from('grocery_products')
      .select('*', { count: 'exact', head: true })
      .is('embedding', null);

    if (error) {
      setError(`Failed to check progress: ${error.message}`);
      setRemainingCount(null);
    } else {
      setRemainingCount(count);
      if (count === 0) {
        setResponseMessage('All products have been processed! 🎉');
      } else {
        setResponseMessage(`Ready to process the next batch.`);
      }
    }
  }, []);

  // Check progress when the page first loads
  useEffect(() => {
    checkProgress();
  }, [checkProgress]);

  // Function to call the Edge Function
  const handleRunBatch = async () => {
    setIsLoading(true);
    setError('');
    setResponseMessage('Processing a batch of 50 products... this can take up to 30 seconds.');

    const { data, error } = await supabase.functions.invoke('generate-embeddings');

    if (error) {
      setError(`Error invoking function: ${error.message}`);
      setResponseMessage('An error occurred.');
    } else {
      setResponseMessage(data.message || 'Batch processed successfully.');
    }

    setIsLoading(false);
    // After a batch runs, check the progress again
    await checkProgress();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 border border-gray-200 dark:border-gray-700">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Generate Product Embeddings</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          This tool processes your products in batches to create the vector embeddings needed for the price comparison feature.
        </p>

        <div className="p-6 mb-6 rounded-lg bg-gray-100 dark:bg-gray-700">
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Status</h2>
          <p className="text-gray-600 dark:text-gray-300 mt-2">{responseMessage}</p>
          {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}

          <div className="mt-4 text-center">
            <p className="text-xl font-medium text-gray-500 dark:text-gray-400">Products Remaining:</p>
            <p className="text-5xl font-bold text-emerald-500">
              {remainingCount === null ? '...' : remainingCount}
            </p>
          </div>
        </div>

        <button
          onClick={handleRunBatch}
          disabled={isLoading || remainingCount === 0}
          className="w-full flex items-center justify-center px-6 py-4 text-lg font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-300 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
        >
          {isLoading ? (
            <>
              <Loader className="animate-spin mr-3" size={24} />
              Processing...
            </>
          ) : (
            'Run Next Batch'
          )}
        </button>
      </div>
    </div>
  );
}