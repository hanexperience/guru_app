// src/hooks/useInvoiceSync.tsx
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'react-hot-toast';
import { RAILWAY_URL } from '@/lib/config';
import { useRouter } from 'next/navigation';
import type { Session } from '@supabase/supabase-js';

// Define a type for the config object to keep it clean
export type ActionPromptConfig = {
  title: string;
  message: React.ReactNode;
  actionLabel?: string;
  gradientClass?: string;
  onConfirm: () => void;
};

export function useInvoiceSync({ onSuccess }: { onSuccess?: () => void; }) {
  const router = useRouter();
  
  // All state related to syncing now lives here
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStore, setSyncStore] = useState<"coles" | "woolworths" | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [promptConfig, setPromptConfig] = useState<ActionPromptConfig | null>(null);
  const [showCompletionPrompt, setShowCompletionPrompt] = useState(false);
  const [completedStore, setCompletedStore] = useState<"coles" | "woolworths" | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentQuote, setCurrentQuote] = useState(0);
  
  const totalInvoices = useRef(0);
  const processedInvoices = useRef(0);
  const invoiceBatch = useRef<{invoice_id: string; base64Pdf: string}[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthToken(session?.access_token ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthToken(session?.access_token ?? null);
    });
    return () => subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    if (isSyncing) {
      const quotes = [
        "Processing your invoice...",
        "Analyzing your purchases...",
        "Transforming receipts into recommendations...",
      ];
      const interval = setInterval(() => setCurrentQuote(p => (p + 1) % quotes.length), 3000);
      return () => clearInterval(interval);
    }
  }, [isSyncing]);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.source !== window || !event.data.action) return;
      const { action, total, invoice_id, base64Pdf, site, loginUrl, processed, text, data } = event.data;

      switch (action) {
        case "startColesBatch":
          totalInvoices.current = total;
          processedInvoices.current = 0;
          invoiceBatch.current = [];
          setStatusText(`Found ${total} invoices. Collecting...`);
          setProgress(15);
          break;

        case "processColesInvoiceBase64":
          invoiceBatch.current.push({ invoice_id, base64Pdf });
          processedInvoices.current++;
          const collectionProgress = 15 + (processedInvoices.current / totalInvoices.current) * 35;
          setProgress(collectionProgress);
          setStatusText(`Collected ${processedInvoices.current} / ${totalInvoices.current} invoices...`);

          if (processedInvoices.current === totalInvoices.current) {
            setStatusText("Adding invoices to the processing queue...");
            setProgress(50);
            try {
              const res = await fetch(`${RAILWAY_URL}/enqueue_coles_batch`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${authToken}` },
                body: JSON.stringify({ invoices: invoiceBatch.current })
              });
              if (!res.ok) throw await res.json();
              const { enqueued_count } = await res.json();
              if (enqueued_count === 0) {
                toast.success("No new invoices were found to process.");
                setIsSyncing(false);
                if (onSuccess) onSuccess();
                return;
              }
              setProgress(100);
              setStatusText(`Sync started for ${enqueued_count} invoices!`);
              toast.success("Sync started! This may take a few minutes in the background.");
              setTimeout(() => {
                setIsSyncing(false);
                setCompletedStore("coles");
                setShowCompletionPrompt(true);
              }, 1500);
            } catch (error: any) {
              if (error.code === '23505') {
                toast.success("All recent invoices have already been synced.");
              } else {
                toast.error(error.message || "An error occurred during Coles sync.");
              }
              setIsSyncing(false);
            }
          }
          break;
        
        case "startWoolworthsBatch":
          if (total === 0) {
            toast.success("Connected to Woolworths, but found no new invoices.");
            setIsSyncing(false);
            if (onSuccess) onSuccess();
            return;
          }
          totalInvoices.current = total;
          processedInvoices.current = 0;
          setProgress(5);
          setStatusText(`Found ${total} invoices. Preparing to sync...`);
          break;
          
        case "updateWoolworthsProgress":
          processedInvoices.current = processed;
          if (totalInvoices.current > 0) setProgress((processed / totalInvoices.current) * 75);
          break;

        case "setWoolworthsStatus":
          setStatusText(text);
          setProgress(75);
          break;
        
        case "woolworthsSyncComplete":
          try {
            if (event.data.status === 'success' && event.data.data) {
              if (event.data.data.length === 0) {
                toast.success("Connected to Woolworths, but found no new order items.");
                setIsSyncing(false);
                if (onSuccess) onSuccess();
                return;
              }
              const res = await fetch(`${RAILWAY_URL}/sync_woolworths_past_shops`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
                body: JSON.stringify({ orders: event.data.data })
              });

              if (!res.ok) throw await res.json();

              toast.success('Woolworths history synced successfully!');
              setProgress(100);
              setStatusText("Analysis complete!");
              setTimeout(() => {
                setIsSyncing(false);
                setCompletedStore("woolworths");
                setShowCompletionPrompt(true);
              }, 1000);
            } else {
              throw new Error(event.data.message || 'Error during extension sync.');
            }
          } catch (err: any) {
            if (err.code === '23505') {
              toast.success("All recent invoices have already been synced.");
            } else {
              toast.error(err.error || err.message || "An error occurred during Woolworths sync.");
            }
            setIsSyncing(false);
          }
          break;

        case "loginRequired":
          setIsSyncing(false);
          setSyncStore(null);
          setPromptConfig({
            title: `Login Required`,
            message: <>Please log in to your <strong>{site}</strong> account to continue.</>,
            onConfirm: () => {
                window.open(loginUrl, '_blank');
                setPromptConfig(null);
            },
          });
          break;
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSuccess, authToken, router]);

  const startSync = (store: 'woolworths' | 'coles') => {
    setPromptConfig(null);
    setIsSyncing(true);
    setSyncStore(store);
    setStatusText("Connecting to browser extension...");
    setProgress(5);
    const action = store === 'woolworths' ? "syncWoolworthsPastShops" : "getColesInvoices";
    window.postMessage({ action }, "*");
  };
  
  const promptSync = (store: 'woolworths' | 'coles') => {
    if (!authToken) return toast.error("Session not ready, please wait.");

    // FIX: Define a gradient class based on the store
    const gradientClass = store === 'woolworths'
      ? 'bg-gradient-to-br from-green-500 to-emerald-600'
      : 'bg-gradient-to-br from-red-500 to-rose-600';

    setPromptConfig({
          title: `Sync ${store === 'woolworths' ? 'Woolworths' : 'Coles'} History`,
          message: (
            <>
              {/* Main instruction, now larger and centered */}
              <p className="text-center text-lg">
                Please ensure you are logged into 
                <strong className="font-bold"> {store === 'woolworths' ? 'Woolworths' : 'Coles'} </strong> 
                in another browser tab before continuing.
              </p>
              
              {/* This is the modified warning */}
              <p className="mt-4 flex items-center justify-center gap-2 text-white font-semibold text-lg animate-pulse">
                ⚠️ Make sure you are logged in first.
              </p>
            </>
          ),
          onConfirm: () => startSync(store),
          gradientClass: gradientClass, // Apply the new class here
        });
      };

  return { 
    isSyncing,
    syncStore,
    progress,
    statusText,
    promptConfig,
    setPromptConfig,
    showCompletionPrompt,
    setShowCompletionPrompt,
    completedStore,
    currentQuote,
    startWoolworthsSync: () => promptSync('woolworths'),
    startColesSync: () => promptSync('coles'),
  };
}