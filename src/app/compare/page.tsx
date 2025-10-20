'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient'; // CORRECTED IMPORT
import { InvoiceComparison } from '@/app/components/InvoiceComparison';
import { Loader } from 'lucide-react';

// Assume this component receives an invoice ID as a prop
const InvoiceDetailsPage = ({ invoiceId }: { invoiceId: number }) => {
  // REMOVED: No need to call createClient() here anymore
  const [comparisonData, setComparisonData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompareClick = async () => {
    setIsLoading(true);
    setError(null);
    setComparisonData(null);

    const { data, error } = await supabase.functions.invoke('compare-invoice', {
      body: { invoice_id: invoiceId },
    });

    if (error) {
      setError(error.message);
      console.error('Error fetching comparison:', error);
    } else {
      setComparisonData(data);
    }
    setIsLoading(false);
  };
  
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold">Invoice Details</h1>
      {/* ... other invoice details here ... */}

      <div className="my-8 text-center">
        <button
          onClick={handleCompareClick}
          disabled={isLoading}
          className="px-6 py-3 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 disabled:bg-gray-400 transition-colors"
        >
          {isLoading ? 'Analyzing Prices...' : 'See What You Could Have Saved'}
        </button>
      </div>

      {isLoading && (
        <div className="flex justify-center items-center my-10">
          <Loader className="animate-spin text-red-500" size={48} />
        </div>
      )}

      {error && (
        <div className="text-center my-10 p-4 bg-red-100 text-red-700 rounded-lg">
          <p><strong>Oops!</strong> Something went wrong: {error}</p>
        </div>
      )}

      {comparisonData && (
        <InvoiceComparison data={comparisonData} />
      )}
    </div>
  );
};

export default InvoiceDetailsPage;