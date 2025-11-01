// SideCart.tsx
'use client'
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import type { GroceryItem, SelectedItem as CartSelectedItemLocal } from './page'
import type { Vendor as AppVendorFromTypes } from './types'
import ActionPrompt from '../components/invoices/ActionPrompt'
import { supabase } from '@/lib/supabaseClient'
import type { SideCartProps as ExternalSideCartProps } from './types'
import { ArrowLeft, AlertTriangleIcon, Trash2, ShoppingCart, Download, ExternalLink, ArrowRight   } from 'lucide-react'; // Cleaned up lucide imports
import { useCart } from '@/contexts/CartContext';
import toast from 'react-hot-toast';
import { useDeviceType } from '@/hooks/useDeviceType';
import { usePlatformDetection } from "@/hooks/usePlatformDetection";

const CHROME_EXTENSION_URL = "https://chromewebstore.google.com/detail/covered/memhohcbdglbiihnajdhokkpaimcpkob";

type SelectedItem = CartSelectedItemLocal;
type Vendor = AppVendorFromTypes;

export interface SideCartProps extends ExternalSideCartProps {
    onAddDynamicProducts: (products: GroceryItem[]) => void;
    startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
    onShowHistory: (id: number, name: string) => void;
}

// --- REMOVED: All analysis-related local types (AnalyzeResponse, RecommendationFromAnalysis, etc.) ---
// --- REMOVED: FailedItemManager component ---

type InjectionStatus = {
  status: 'idle' | 'sending' | 'complete' | 'partial';
  successCount?: number;
  failCount?: number;
  store?: 'woolworths' | 'coles';
};

const SendStatusFooter = ({ status, onSend, onClear, onReset, store, canSend, extensionInstalled, isMobileBrowser }) => {
    const STORE_URLS = {
        woolworths: { name: 'Woolworths', cartUrl: 'https://www.woolworths.com.au/shop/cart' },
        coles: { name: 'Coles', cartUrl: 'https://www.coles.com.au' }
    };
    const storeName = STORE_URLS[store]?.name || store.charAt(0).toUpperCase() + store.slice(1);
    
    // The "Send to Store" button should be visible if you're on a mobile browser OR on desktop with the extension.
    const showSendButton = isMobileBrowser || extensionInstalled;

    if (status.status === 'sending') {
        return ( <div className="p-4 text-center"><div className="flex items-center justify-center space-x-2 text-gray-500"><svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.836-3.582A8.001 8.001 0 0020.918 10H20v-5h.582M4 12a8 8 0 1016 0A8 8 0 004 12z"/></svg><span className="font-semibold">Sending items to {storeName}...</span></div></div> );
    }
    if (status.status === 'complete' || status.status === 'partial') {
        return ( <div className="p-4 space-y-3"><div className="flex items-center justify-center space-x-2 text-green-600 dark:text-green-400"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg><p className="font-semibold text-center">{status.successCount} of {status.successCount + (status.failCount || 0)} items in {storeName} cart!</p></div><div className="flex space-x-2"><button onClick={onClear} className="px-3 py-2 text-sm font-semibold rounded-lg bg-red-500 hover:bg-red-600 text-white">Clear</button>{canSend ? (<button onClick={onSend} className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold"><ArrowRight size={16} /><span>Send</span></button>) : (<button onClick={onReset} className="flex-1 py-2 px-4 text-sm font-semibold rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700">Done</button>)}<button onClick={() => window.open(STORE_URLS[status.store]?.cartUrl, '_blank')} className="flex-1 py-2 px-4 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center justify-center space-x-2"><span>Checkout</span><ExternalLink size={16} /></button></div></div> );
    }

    // Default Idle State
    return (
        <div className={`p-4 border-t flex items-center justify-between`}>
            <button onClick={onClear} className="flex items-center space-x-2 text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium">
              <ShoppingCart size={16} />
              <span>Clear</span>
            </button>
            <div className="flex flex-col items-end space-y-1">
                {showSendButton ? (
                    canSend ? (
                        <button onClick={onSend} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium">
                          <ArrowRight size={16} />
                          <span>Send to {storeName}</span>
                        </button>
                    ) : (
                        <button disabled className="flex items-center space-x-2 bg-gray-400 text-white px-4 py-2 rounded-lg cursor-not-allowed">
                          <span>Select a Store</span>
                        </button>
                    )
                ) : (
                    // This will now ONLY show on desktop when the extension isn't installed.
                    <button
                      onClick={() => window.open(CHROME_EXTENSION_URL, '_blank')}
                      className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium"
                    >
                      <Download size={16} />
                      <span>Download Extension</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default function SideCart(props: SideCartProps) {
  const {
    isOpen,
    onClose,
    selectedItems,
    onQuantityChange,
    vendorFilter,
    setVendorFilter,
    sendToStore,
    startGuidedSearch,
    extensionInstalled,
    onShowHistory,
  } = props;

  const isDark = false;
  const [promptConfig, setPromptConfig] = useState<{ title: string; message: React.ReactNode; gradientClass?: string; onConfirm: () => void; } | null>(null);

  const { 
    handleSwap: contextHandleSwap, 
    logSavingEvent, 
    adjustCurrentSessionSavings, 
    dynamicProducts,
  } = useCart(); 
    
  const [injectionStatus, setInjectionStatus] = useState<InjectionStatus>({ status: 'idle' });
  const { isNativeApp, isMobileBrowser } = useDeviceType();
  // --- END CLEANED UP CONTEXT AND STATE ---

  const getItemData = useCallback((target_db_id: number): any => {
    const foundInGrocery = props.groceryItems?.find(item => item && (item.db_id ?? item.id) === target_db_id);
    if (foundInGrocery) {
        return foundInGrocery;
    }
    const foundInDynamic = dynamicProducts?.find(item => item && (item.db_id ?? item.id) === target_db_id);
    if (foundInDynamic) {
        return foundInDynamic;
    }
    return undefined;
  }, [props.groceryItems, dynamicProducts]);

  const cartEntries = useMemo(() =>
    Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data }))
    .filter(entry => !!getItemData(entry.db_id)), 
    [selectedItems, getItemData]
  );
  
  // --- REMOVED: findAlternativesForItems (and its call within the useEffect) ---

  // --- CLEANED UP useEffect for extension messages ---
  useEffect(() => {
    const handleExtensionMessages = (event: MessageEvent) => {
        const { action, ...data } = event.data;
        if (event.source !== window || !action) return;

        if (action === 'injectionStatusUpdate') {
            setInjectionStatus({
                status: data.status,
                successCount: data.successCount,
                failCount: data.failCount,
                store: data.store,
            });

            if (data.status === 'complete') {
                props.onClearAll();
            }
        }
    };

    window.addEventListener('message', handleExtensionMessages);
    return () => window.removeEventListener('message', handleExtensionMessages); 
  }, [props.onClearAll]); 
  
  // --- REMOVED: handleAnalyze, onAcceptSwap, handleSwapBack, onApplyAll, toggleAxis, handleUpgradeClick (and all related state logic) ---

  const handleClearAndReset = () => {
    props.onClearAll();
    setInjectionStatus({ status: 'idle' });
    toast.success("Cart cleared and reset!");
  };

  const getItemStore = (item: any): 'woolworths' | 'coles' | 'both' | 'none' => {
      if (!item) return 'none';
      const isWoolies = !!(item.vendor === 'woolworths' || item.store === 'woolworths' || item.woolworths_product_id);
      const isColes = !!(item.vendor === 'coles' || item.store === 'coles' || item.coles_product_id);
      if (isWoolies && isColes) return 'both';
      if (isWoolies) return 'woolworths';
      if (isColes) return 'coles';
      return 'none';
  };
  const vendorsInCart = useMemo(() => {
    const vendors = new Set<'woolworths' | 'coles'>();
    cartEntries.forEach(({ db_id }) => {
      const item = getItemData(db_id);
      if (item && 'woolworths_product_id' in item && item.woolworths_product_id) vendors.add('woolworths');
      if (item && 'coles_product_id' in item && item.coles_product_id) vendors.add('coles');
    });
    return Array.from(vendors);
  }, [cartEntries, getItemData]);
  const vendorTabs: Vendor[] = useMemo(() => {
    const tabs: Vendor[] = [];
    const hasWoolies = vendorsInCart.includes('woolworths');
    const hasColes = vendorsInCart.includes('coles');
    if (hasWoolies && hasColes) tabs.push('all');
    if (hasWoolies) tabs.push('woolworths');
    if (hasColes) tabs.push('coles');
    return tabs.length > 0 ? tabs : ['all'];
  }, [vendorsInCart]);
  useEffect(() => {
    if (vendorTabs.length > 0 && !vendorTabs.includes(vendorFilter)) {
      setVendorFilter(vendorTabs[0] || 'all');
    } else if (vendorTabs.length === 0 && vendorFilter !== 'all') {
      setVendorFilter('all');
    }
  }, [vendorTabs, vendorFilter, setVendorFilter]);
  const filteredCartEntries = useMemo(() => cartEntries.filter(({ db_id }) => {
    const item = getItemData(db_id);
    if (vendorFilter === 'all') return true;
    const store = getItemStore(item);
    return store === vendorFilter || store === 'both';
  }), [cartEntries, getItemData, vendorFilter]);

  const handleSend = (store: Exclude<Vendor, "all">) => {
    if (isMobileBrowser) {
        const itemsForUrl = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id) as GroceryItem;
            if (!item || quantity <= 0) return null;
            
            const code = store === 'woolworths' ? item.woolworths_product_id : item.coles_product_id;
            if (!code) return null;
            
            return `${code}_${quantity}`;
        }).filter(Boolean) as string[];

        if (itemsForUrl.length === 0) {
            toast.error(`No items for ${store} to send.`);
            return;
        }

        const cartUrl = store === 'woolworths'
            ? `https://www.woolworths.com.au/shop/add-items-to-cart?items=${itemsForUrl.join(',')}`
            : `https://www.coles.com.au/ext-cart?product_ids=${itemsForUrl.join('&product_ids=')}`;
        
        toast.success(`Opening ${store} cart...`);
        window.open(cartUrl, '_blank');
        return;
    }

    const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
        const item = getItemData(db_id);
        if (!item) return null;
        let code: string | undefined | null = null;
        if ('woolworths_product_id' in item || 'coles_product_id' in item) {
            const gItem = item as GroceryItem;
            code = store === 'woolworths' ? gItem.woolworths_product_id : gItem.coles_product_id;
        } 
        if (!code) return null;
        
        let sanitizedCode = typeof code === 'string' ? code.trim() : '';
        if (sanitizedCode.length === 0) return null;
        
        sanitizedCode = (store === 'coles' && sanitizedCode.includes('_')) ? sanitizedCode.split('_')[0] : sanitizedCode;
        return { vendor_product_code: sanitizedCode, quantity: quantity, item_name: item.item_name };

    }).filter((x): x is { vendor_product_code: string; quantity: number; item_name?: string } => x !== null);

    if (itemsToSend.length === 0) {
        toast.error(`No items for ${store} to send.`);
        return;
    }

    if (isNativeApp) {
        startGuidedSearch(store, itemsToSend);
    } else {
        setPromptConfig({
            title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
            message: (<p>Sending <strong>{itemsToSend.length}</strong> items to {store.charAt(0).toUpperCase() + store.slice(1)}.</p>),
            onConfirm: () => {
                setPromptConfig(null);
                if (typeof sendToStore === 'function') {
                    sendToStore(store, itemsToSend);
                }
            },
        });
    }
  };


  const visibleEntries = filteredCartEntries;
  const cartTotal = useMemo(() => visibleEntries.reduce((sum, { price, quantity }) => sum + (price * quantity), 0), [visibleEntries] );
  const itemCount = useMemo(() => visibleEntries.reduce((sum, { quantity }) => sum + quantity, 0), [visibleEntries]);

  // --- CLEANED UP ProductCard Component ---
  const ProductCard = ({ id: db_id_str, sel, onShowHistory }: { 
    id: string, 
    sel: SelectedItem, 
    onShowHistory: (id: number, name: string) => void 
  }) => {
    const numericId = Number(db_id_str);
    const item = getItemData(numericId);
    
    if (!item) {
      return (
        <motion.div layout className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
            <div className="flex-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2 animate-pulse"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
            </div>
          </div>
        </motion.div>
      );
    }

    const imageUrl = item.image_url || (item.woolworths_product_id ? `https://cdn0.woolworths.media/content/wowproductimages/large/${item.woolworths_product_id}.jpg` : '/api/placeholder/400/400');
    const displayName = item?.product_name || item?.item_name || 'Unnamed Product';    
    return (
      <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className={`p-4 rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="flex items-start space-x-4">
          <div className="relative w-20 h-20 flex-shrink-0">
            <Image 
              src={imageUrl} 
              alt={displayName} 
              fill 
              className="object-contain rounded-lg" 
              onError={(e) => e.currentTarget.src = '/images/placeholder.png'}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
              <h4 className={`font-semibold text-sm leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{displayName}</h4>
              <button 
                onClick={() => onShowHistory(numericId, displayName)}
                className="ml-2 p-1.5 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex-shrink-0"
                title="Show Price History"
              >
                <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8V6m0 4v-2m0 4v-2m0 4v-2m4-12H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zM4 18l4-5 4 5 6-6"/></svg>
              </button>
            </div>
            
            <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>${(sel.price ?? 0).toFixed(2)} each</p>
            
            <div className="flex items-center justify-between mt-2">
              <div className={`flex items-center rounded-lg ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <button onClick={() => onQuantityChange(numericId, -1, sel.price)} className={`p-2 transition-opacity rounded-l-lg ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'} disabled:opacity-50`} disabled={sel.quantity <= 0}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 12H6"/></svg>
                </button>
                <span className={`px-4 py-2 text-sm font-semibold min-w-[3rem] text-center ${isDark ? 'text-white' : 'text-gray-700'}`}>{sel.quantity}</span>
                <button onClick={() => onQuantityChange(numericId, 1, sel.price)} className={`p-2 transition-opacity rounded-r-lg ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
                </button>
              </div>
              <div className="text-right">
                <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>${(sel.price * sel.quantity).toFixed(2)}</p>
              </div>
            </div>

          </div>
        </div>
      </motion.div>
    );
  };

 if (!isOpen) return null;
 
 return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="side-cart-backdrop"
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
              onClick={onClose}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            />
            
            <motion.div
              key="side-cart-panels"
              className="fixed top-0 right-0 bottom-0 flex z-50"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <motion.div className={`${isMobileBrowser ? 'w-full max-w-md' : 'w-96'} flex flex-col overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900' : 'bg-slate-50'}`}>
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                      <div className="flex items-center justify-between">
                          <div>
                              <h3 className="text-xl font-bold">Your Cart</h3>
                              <p className="text-blue-100 text-sm">{itemCount} items • ${cartTotal.toFixed(2)} total</p>
                          </div>
                          <div className="flex items-center gap-2">
                              <button 
                                  onClick={handleClearAndReset}  
                                  className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium flex items-center gap-1.5 px-3"
                                  disabled={itemCount === 0}
                              >
                                  <Trash2 size={16} />
                                  Clear
                              </button>
                              <button onClick={onClose} className="p-2 bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition-colors">&times;</button>
                          </div>
                      </div>
                  </div>

                <div className={`p-4 border-b ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                  <div className={`flex p-1 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                    {vendorTabs.map(v => (
                      <button key={v} onClick={() => setVendorFilter(v)} className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${vendorFilter === v ? (isDark ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white shadow-sm') : (isDark ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50')}`}>{v === 'all' ? 'All Items' : v.charAt(0).toUpperCase() + v.slice(1)}</button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  <AnimatePresence>
                    {/* REMOVED: Potential Savings Warning */}
                  </AnimatePresence>

                  {visibleEntries.length === 0 ? (
                    <div className={`flex flex-col items-center justify-center h-full p-8 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        <ShoppingCart size={48} className="mb-4 opacity-70" />
                        <h4 className={`text-lg font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Your cart is empty</h4>
                        <p className="text-sm mt-1">Add items from the Grocery Hub to see them here.</p>
                    </div>
                  ) : (
                    <div className="p-4 space-y-3">
                  <AnimatePresence>
                    {visibleEntries.map(({ db_id, ...selData }) => {
                      if (typeof db_id !== 'number') return null;
                      return (<ProductCard 
                                key={`cart-item-${db_id}`} 
                                id={String(db_id)} 
                                sel={selData as SelectedItem} 
                                onShowHistory={onShowHistory}
                             />);
                    })}
                  </AnimatePresence>
                    </div>
                  )}
                </div>
                
                {/* --- FOOTER AREA --- */}
                <div className="mt-auto">
                    <div className="p-4 border-t space-y-3 bg-white dark:bg-gray-850 dark:border-gray-700">
                        
                        {/* REMOVED: All Smart Recommendations/Analysis UI */}

                        {/* --- DEVICE-SPECIFIC SEND BUTTONS --- */}
                        {isMobileBrowser ? (
                            <div className="flex flex-col gap-2">
                                <button onClick={() => handleSend('woolworths')} className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-green-600 hover:bg-green-700" disabled={!vendorsInCart.includes('woolworths')}>
                                    Send to Woolworths
                                </button>
                                <button onClick={() => handleSend('coles')} className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-red-600 hover:bg-red-700" disabled={!vendorsInCart.includes('coles')}>
                                    Send to Coles
                                </button>
                            </div>
                        ) : (
                            <SendStatusFooter
                                status={injectionStatus}
                                store={vendorFilter}
                                canSend={vendorFilter !== 'all' && vendorTabs.includes(vendorFilter)}
                                extensionInstalled={extensionInstalled}
                                isMobileBrowser={isMobileBrowser}
                                onSend={() => handleSend(vendorFilter as Exclude<Vendor, 'all'>)}
                                onClear={handleClearAndReset}
                                onReset={() => setInjectionStatus({ status: 'idle' })}
                            />
                        )}
                    </div>
                </div>
              </motion.div>
            </motion.div>
            {promptConfig && (
              <div className="relative z-[60]">
                <ActionPrompt
                    key="action-prompt"
                    title={promptConfig.title}
                    message={promptConfig.message}
                    gradientClass={promptConfig.gradientClass}
                    onConfirm={promptConfig.onConfirm}
                    onCancel={() => setPromptConfig(null)}
                    actionLabel="Continue"
                />
              </div>
            )}
          </>
        )}
      </AnimatePresence>
    </>
  );
}