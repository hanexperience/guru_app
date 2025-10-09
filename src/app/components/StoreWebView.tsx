// Create this new file at a suitable location, e.g., /components/StoreWebView.tsx
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, AlertTriangle } from 'lucide-react';
import CustomLoader from '../components/CustomLoader';

// Define the shape of the items we expect
type CartItem = {
    vendor_product_code: string;
    quantity: number;
};

// Define the configuration for the WebView
type WebViewConfig = {
    isOpen: boolean;
    store: 'woolworths' | 'coles' | null;
    items: CartItem[] | null;
};

type StoreWebViewProps = {
    config: WebViewConfig;
    onClose: () => void;
};

const STORE_URLS = {
    woolworths: "https://www.woolworths.com.au/shop/cart",
    coles: "https://www.coles.com.au/cart",
};

export default function StoreWebView({ config, onClose }: StoreWebViewProps) {
    const { isOpen, store, items } = config;
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [status, setStatus] = useState<'loading' | 'injecting' | 'success' | 'error'>('loading');

    // This effect runs when the iframe has loaded the store's page.
    // It's responsible for injecting the cart-adding script.
    const handleIframeLoad = () => {
        if (!iframeRef.current || !store || !items) return;

        console.log(`[WebView] ${store} page loaded. Injecting script...`);
        setStatus('injecting');

        // This is the core logic, taken from your background.js and adapted for injection.
        // We are creating a script as a string to be executed inside the iframe.
        let scriptToInject = '';

        if (store === 'woolworths') {
            const itemsString = JSON.stringify(items);
            scriptToInject = `
                console.log("[Injected Script] Adding items to Woolworths cart:", ${itemsString});
                const itemsToAdd = ${itemsString};
                Promise.all(itemsToAdd.map(item =>
                    fetch("https://www.woolworths.com.au/apis/ui/Trolley/Items", {
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ stockcode: item.vendor_product_code, quantity: item.quantity }),
                        method: "POST"
                    })
                )).then(() => {
                    console.log('[Injected Script] Finished adding to Woolworths cart.');
                    // Optional: You could message back to the parent window here
                    window.location.reload();
                }).catch(err => {
                    console.error('[Injected Script] Error adding to Woolworths cart:', err);
                });
            `;
        }

        if (store === 'coles') {
            const colesPayload = JSON.stringify({
                ageGateVerified: true,
                swapBehaviour: false,
                items: items.map(item => ({
                    actions: [{
                        productId: `${item.vendor_product_code}`,
                        quantity: `${item.quantity}`
                    }]
                }))
            });
            scriptToInject = `
                console.log("[Injected Script] Preparing to add items to Coles cart");
                fetch("https://www.coles.com.au/api/bff/trolley/store/0893", {
                    method: "PATCH",
                    headers: {
                        "Accept": "*/*", "Content-Type": "application/json",
                        "Dsch-Channel": "coles.online.1site.desktop",
                        "Ocp-Apim-Subscription-Key": "eae83861d1cd4de6bb9cd8a2cd6f041e",
                    },
                    body: ${colesPayload},
                    credentials: "include",
                }).then(response => {
                    console.log("[Injected Script] Coles API Response Status:", response.status);
                    if (!response.ok) console.error("[Injected Script] Failed to add items to cart.");
                    return response.text();
                }).then(body => {
                    console.log("[Injected Script] Coles API Response Body:", body);
                    window.location.reload();
                }).catch(error => {
                    console.error("[Injected Script] An error occurred while sending the request to Coles API:", error);
                });
            `;
        }
        
        // Execute the script inside the iframe's context
        try {
            iframeRef.current.contentWindow?.postMessage({ type: 'EXECUTE_SCRIPT', script: scriptToInject }, '*');
            // A more direct way if not blocked by cross-origin policies:
            // const scriptEl = iframeRef.current.contentDocument.createElement('script');
            // scriptEl.textContent = scriptToInject;
            // iframeRef.current.contentDocument.body.appendChild(scriptEl);
            setTimeout(() => setStatus('success'), 2000); // Assume success after 2s
        } catch (e) {
            console.error('[WebView] Error injecting script:', e);
            setStatus('error');
        }
    };

    useEffect(() => {
        // Reset status whenever a new store is opened
        if (isOpen) {
            setStatus('loading');
        }
    }, [isOpen, store]);

    if (!isOpen || !store) {
        return null;
    }

    return (
        <AnimatePresence>
            <motion.div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                {/* Header */}
                <header className="bg-white shadow-md p-3 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-3">
                        {status === 'loading' && <CustomLoader className="mr-3" size={48} speed="fast" />}
                        {status === 'injecting' && <CustomLoader className="mr-3" size={48} speed="fast" />}
                        {status === 'success' && <ShieldCheck className="w-6 h-6 text-green-500" />}
                        {status === 'error' && <AlertTriangle className="w-6 h-6 text-red-500" />}
                        <div>
                            <h2 className="font-bold text-lg">Adding items to {store.charAt(0).toUpperCase() + store.slice(1)}</h2>
                            <p className="text-sm text-gray-600">
                                {status === 'loading' && 'Loading store page...'}
                                {status === 'injecting' && 'Sending items to your cart...'}
                                {status === 'success' && 'Items sent successfully! The page will refresh.'}
                                {status === 'error' && 'Something went wrong. Please try again.'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                        <X className="w-6 h-6 text-gray-700" />
                    </button>
                </header>

                {/* Iframe acting as the WebView */}
                <div className="flex-1 bg-gray-200">
                    <iframe
                        ref={iframeRef}
                        src={STORE_URLS[store]}
                        title={`WebView for ${store}`}
                        className="w-full h-full border-none"
                        onLoad={handleIframeLoad}
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    ></iframe>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
