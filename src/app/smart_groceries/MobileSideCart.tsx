"use client"; 

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import type { GroceryItem, SelectedItem, Vendor } from './types';
import { useCart } from '@/contexts/CartContext'; 
import { Trash2, AlertTriangleIcon, Bookmark } from 'lucide-react';
import toast from 'react-hot-toast';
import { Browser } from '@capacitor/browser';
import CustomLoader from '../components/CustomLoader'; 
import { usePlatformDetection } from "@/hooks/usePlatformDetection";

const allAxes = ['diet', 'budget', 'allergies', 'sustainability', 'protein', 'sugar'] as const;

interface MobileSideCartProps {
    isOpen: boolean;
    onClose: () => void;
    groceryItems: GroceryItem[];
    onQuantityChange: (id: number, delta: number, price: number) => void;
    onClearAll: () => void;
    vendorFilter: Vendor;
    setVendorFilter: (v: Vendor) => void;
    startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
    onShowHistory: (id: number, name: string) => void;
}

export default function MobileSideCart(props: MobileSideCartProps) {
  const {
    isOpen,
    onClose,
    groceryItems,
    onQuantityChange,
    onClearAll,
    vendorFilter,
    setVendorFilter,
    onAddDynamicProducts,
    onSwap,
    onShowHistory,
  } = props;

  
  const isDark = false; 
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const { priceAnalysis, dynamicProducts, selectedItems } = useCart(); // Get selectedItems here
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();
  const isMobileApp = isIOS || isAndroid;

 
const getItemData = useCallback((target_db_id: number): any => {
    // 1. Check main grocery list
    const foundInGrocery = groceryItems?.find(item => item && typeof item.id === 'number' && item.id === target_db_id);
    if (foundInGrocery) return foundInGrocery;

    // 2. Check items added dynamically (like from a previous analysis)
    const foundInDynamic = dynamicProducts?.find(item => item && typeof item.id === 'number' && item.id === target_db_id);
    if (foundInDynamic) return foundInDynamic;

    // 3. Fallback: Check the *current* analysis data
    return undefined;
  }, [groceryItems, dynamicProducts]);


  const cartEntries = useMemo(() => Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data }))
    // Add this filter line
    .filter(entry => !!getItemData(entry.db_id)), 
  [selectedItems, getItemData]); // Now this is correct

  const vendorsInCart = useMemo(() => {
    const vendors = new Set<'woolworths' | 'coles'>();
    cartEntries.forEach(({ db_id }) => {
      const item = getItemData(db_id); // <-- Safely get the item
      // Safely check for the properties
      if (item && 'woolworths_product_id' in item && item.woolworths_product_id) vendors.add('woolworths');
      if (item && 'coles_product_id' in item && item.coles_product_id) vendors.add('coles');
    });
    return Array.from(vendors);
  }, [cartEntries, getItemData]);
  
  const vendorTabs: Vendor[] = useMemo(() => {
    const tabs: Vendor[] = [];
    if (vendorsInCart.includes('woolworths') && vendorsInCart.includes('coles')) tabs.push('all');
    if (vendorsInCart.includes('woolworths')) tabs.push('woolworths');
    if (vendorsInCart.includes('coles')) tabs.push('coles');
    return tabs.length > 0 ? tabs : ['all'];
  }, [vendorsInCart]);

  useEffect(() => {
    if (vendorTabs.length > 0 && !vendorTabs.includes(vendorFilter)) {
      setVendorFilter(vendorTabs[0] || 'all');
    }
  }, [vendorTabs, vendorFilter, setVendorFilter]);

  const getItemStore = (item: any): 'woolworths' | 'coles' | 'both' | 'none' => {
      if (!item) return 'none';
      const isWoolies = !!(item.vendor === 'woolworths' || item.store === 'woolworths' || item.woolworths_product_id);
      const isColes = !!(item.vendor === 'coles' || item.store === 'coles' || item.coles_product_id);
      if (isWoolies && isColes) return 'both';
      if (isWoolies) return 'woolworths';
      if (isColes) return 'coles';
      return 'none';
  };

  const filteredCartEntries = useMemo(() => cartEntries.filter(({ db_id }) => {
    const item = getItemData(db_id);
    if (vendorFilter === 'all') return true;
    const store = getItemStore(item);
    return store === vendorFilter || store === 'both';
  }), [cartEntries, getItemData, vendorFilter]);
  
  const canSendToWoolworths = vendorsInCart.includes('woolworths') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.woolworths_product_id);
  const canSendToColes = vendorsInCart.includes('coles') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.coles_product_id);

  const cartTotal = useMemo(() => filteredCartEntries.reduce((sum, { price, quantity }) => sum + (price * quantity), 0), [filteredCartEntries]);
  const itemCount = useMemo(() => filteredCartEntries.reduce((sum, { quantity }) => sum + quantity, 0), [filteredCartEntries]);

  const totalPotentialSavings = useMemo(() => {
    return Object.entries(selectedItems).reduce((total, [idStr, item]) => {
      const numericId = Number(idStr);
      const analysis = priceAnalysis[numericId];
      if (analysis?.isPriceHigh && analysis.medianPrice > 0) {
        const potentialSavingPerUnit = item.price - analysis.medianPrice;
        if (potentialSavingPerUnit > 0) {
          total += potentialSavingPerUnit * item.quantity;
        }
      }
      return total;
    }, 0);
  }, [selectedItems, priceAnalysis]);



const handleSend = useCallback(async (store: Exclude<Vendor, "all">) => {
  
    (async () => { // Fire-and-forget async function
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) { // Only log if user is signed in
          const itemsToLog = filteredCartEntries
            .filter(({ db_id }) => {
              // Ensure item is valid for the selected store
              const item = getItemData(db_id);
              if (!item) return false;
              if (store === 'woolworths') return !!item.woolworths_product_id;
              if (store === 'coles') return !!item.coles_product_id;
              return false;
            })
            .map(({ db_id, quantity, price }) => {
              const itemData = getItemData(db_id);
              let vendor_product_code = store === 'woolworths' 
                ? itemData?.woolworths_product_id 
                : itemData?.coles_product_id;

              // Match sanitization logic for Coles from this file's send logic
              if (store === 'coles' && vendor_product_code && vendor_product_code.includes('_')) {
                  vendor_product_code = vendor_product_code.split('_')[0];
              }
              
              return {
                product_id: db_id,
                name: itemData?.item_name || 'Unknown Item',
                quantity,
                price,
                vendor_product_code: vendor_product_code
              };
            });

          if (itemsToLog.length > 0) {
            const total_price = itemsToLog.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const item_count = itemsToLog.length;

            // Insert into DB. We don't block the UI on this.
            const { error } = await supabase.from('checkout').insert({
              user_id: user.id,
              store: store,
              items: itemsToLog,
              item_count: item_count,
              total_price: total_price
            });
            
            if (error) {
              console.error('Failed to log checkout:', error.message);
            }
          }
        }
      } catch (error) {
        console.error('Error logging checkout:', error);
      }
    })(); // <-- Immediately invoke
    // --- WOOLWORTHS LOGIC (Stays the same) ---
    if (store === 'woolworths') {
        const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id);
            if (!item) return null;
            const code = item.woolworths_product_id;
            if (!code || quantity <= 0) return null;
            return `${code}_${quantity}`; // Format: [PRODUCT_ID]_[QUANTITY]
        }).filter(Boolean);

        if (itemsToSend.length === 0) {
            toast.error(`No items for Woolworths to send.`);
            return;
        }
        
        const cartUrl = `https://www.woolworths.com.au/shop/add-items-to-cart?items=${itemsToSend.join(',')}`;
        try {
            await Browser.open({ url: cartUrl });
        } catch (error) {
            toast.error("Could not open browser. Please try again.");
        }
        return; // Exit after handling Woolworths
    }

    // --- NEW, CORRECT COLES LOGIC ---
    if (store === 'coles') {
        const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id);
            if (!item) return null;
            
            const code = item.coles_product_id; // This might be "123456_0_1"
            if (!code || quantity <= 0) return null;

            // 1. Get the base ID by splitting at the FIRST underscore
            const baseId = code.split('_')[0]; 
            
            // 2. Create the correct format: [BASE_ID]_[QUANTITY]
            return `${baseId}_${quantity}`;
        }).filter(Boolean);

        if (itemsToSend.length === 0) {
            toast.error(`No items for Coles to send.`);
            return;
        }

        // 3. Create the URL with a single "product_ids" param and comma-separated items
        const cartUrl = `https://www.coles.com.au/ext-cart?product_ids=${itemsToSend.join(',')}`;

        try {
            await Browser.open({ url: cartUrl });
        } catch (error) {
            toast.error("Could not open browser. Please try again.");
        }
        return; // Exit after handling Coles
    }
  }, [filteredCartEntries, getItemData]);
  
  const handleSaveList = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        setSaveStatus({type: 'error', message: 'You must be logged in.'});
        setIsSaving(false);
        return;
    }
    if (filteredCartEntries.length === 0) {
        setSaveStatus({type: 'error', message: 'Your cart for this store is empty.'});
        setIsSaving(false);
        return;
    }

    const defaultListName = vendorFilter === 'all' ? 'My Shopping List' : `${vendorFilter.charAt(0).toUpperCase() + vendorFilter.slice(1)} List`;
    const listName = prompt("Name your list:", defaultListName);

    if (!listName || listName.trim() === '' || listName.length > 100) {
        setSaveStatus({ type: 'error', message: 'Invalid list name.' });
        setIsSaving(false);
        return;
    }

    const itemsToSave = filteredCartEntries.map(({ db_id, quantity, price }) => {
      const itemData = getItemData(db_id) as GroceryItem;
      return {
        product_id: db_id, name: itemData?.item_name || 'Unknown Item',
        quantity, price, image_url: itemData?.image_url,
        vendor: vendorFilter === 'all' ? (itemData.woolworths_product_id ? 'woolworths' : 'coles') : vendorFilter,
      };
    });

    const { error } = await supabase.from('shopping_lists').insert({
        user_id: user.id, list_name: listName.trim(), items: itemsToSave, vendor: vendorFilter 
    });
    
    if (error) {
      setSaveStatus({ type: 'error', message: `Failed to save: ${error.message}` });
    } else {
      setSaveStatus({ type: 'success', message: `List "${listName.trim()}" saved!` });
      onClearAll();
      setTimeout(() => onClose(), 2000);
    }
    setIsSaving(false);
  };

  
  const ProductCard = ({ id, sel, onShowHistory }: { id: number, sel: SelectedItem, onShowHistory: (id: number, name: string) => void }) => {
    const item = getItemData(id);
    const analysisResult = priceAnalysis[id];

    if (!item) return null;
    const imageUrl = (item as GroceryItem).image_url || '/api/placeholder/200/200';
    const displayName = item?.product_name || item?.item_name || 'Unnamed Product';    
    return (
      <motion.div layout className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="flex items-start space-x-4">
          <div className="relative w-16 h-16 flex-shrink-0">
            <Image src={imageUrl} alt={displayName} fill className="object-contain rounded-lg" onError={(e) => e.currentTarget.src = '/images/placeholder.png'}/>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm leading-tight text-gray-900">{displayName}</h4>
            
            {analysisResult?.isPriceHigh && (
              <div 
                onClick={() => onShowHistory(id, displayName)}
                className="flex items-center text-xs mt-1.5 cursor-pointer group"
              >
                <AlertTriangleIcon className="w-4 h-4 text-amber-500 mr-1.5 flex-shrink-0 group-hover:scale-110 transition-transform" />
                <span className="text-gray-600 group-hover:text-gray-900 transition-colors">
                  Price may drop to ~<span className="font-semibold">${analysisResult.medianPrice.toFixed(2)}</span> around <span className="font-semibold">{analysisResult.predictedDate}</span>
                </span>
              </div>
            )}

            <p className="text-sm text-gray-500 mt-1">${sel.price.toFixed(2)} each</p>
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center rounded-lg bg-gray-50">
                <button onClick={() => onQuantityChange(id, -1, sel.price)} className="p-2 text-gray-400 hover:text-gray-700" disabled={sel.quantity <= 0}>-</button>
                <span className="px-4 py-1 text-sm font-semibold text-gray-700">{sel.quantity}</span>
                <button onClick={() => onQuantityChange(id, 1, sel.price)} className="p-2 text-gray-400 hover:text-gray-700">+</button>
              </div>
              <p className="font-semibold text-gray-900">${(sel.price * sel.quantity).toFixed(2)}</p>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };


  return (
    <>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
              <motion.div className="fixed top-0 right-0 bottom-0 w-full max-w-md flex flex-col bg-slate-50 shadow-2xl z-50 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
            
              <header className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-bold">Your Cart</h3>
                        <p className="text-blue-100 text-sm">{itemCount} items • ${cartTotal.toFixed(2)} total</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={onClearAll} 
                            className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium flex items-center gap-1.5 px-3"
                            disabled={itemCount === 0}
                        >
                            <Trash2 size={16} />
                            Clear
                        </button>
                        <button 
                            onClick={handleSaveList} 
                            className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium flex items-center gap-1.5 px-3"
                            disabled={isSaving || filteredCartEntries.length === 0} 
                        >
                            <Bookmark size={16} />
                            {isSaving ? 'Saving...' : 'Save List'}
                        </button>
                        <button onClick={onClose} className="p-2 bg-white/20 rounded-full text-2xl leading-none w-8 h-8 flex items-center justify-center">&times;</button>
                    </div>
                </div>
              </header>
              <div className="p-4 border-b bg-gray-100 border-gray-200">
                <div className="flex p-1 rounded-lg bg-white shadow-sm">
                  {vendorTabs.map(v => (<button key={v} onClick={() => setVendorFilter(v)} className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${vendorFilter === v ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>{v === 'all' ? 'All' : v.charAt(0).toUpperCase() + v.slice(1)}</button>))}
                </div>
              </div>
              <main className="flex-1 overflow-y-auto p-4">
                <AnimatePresence>
                  {totalPotentialSavings > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -20, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -20, height: 0 }}
                      className="pb-3"
                    >
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3">
                        <AlertTriangleIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
                        <p className="text-sm text-amber-800">
                          You could save approx. <span className="font-bold">${totalPotentialSavings.toFixed(2)}</span> by waiting to purchase the flagged items.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                <div className="space-y-3">
                    {filteredCartEntries.length > 0 ? (
                        filteredCartEntries.map(({ db_id, ...selData }) => (
                            <ProductCard key={db_id} id={db_id} sel={selData as SelectedItem} onShowHistory={onShowHistory} />
                        ))
                    ) : (
                        <div className="text-center py-20 text-gray-500"><p>Your cart is empty.</p></div>
                    )}
                </div>
              </main>
            <footer className="p-4 border-t bg-white space-y-3">

                <div className="flex flex-col gap-2">
                    {canSendToWoolworths && (
                        <button
                            onClick={() => handleSend('woolworths')}
                            className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-green-600 hover:bg-green-700 disabled:bg-gray-400"
                            disabled={!canSendToWoolworths}
                        >
                            Send to Woolworths
                        </button>
                    )}
                    {canSendToColes && (
                        <button
                            onClick={() => handleSend('coles')}
                            className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-red-600 hover:bg-red-700 disabled:bg-gray-400"
                            disabled={!canSendToColes}
                        >
                            Send to Coles
                        </button>
                    )}
                </div>
                
                {saveStatus && <p className={`text-sm text-center ${saveStatus.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{saveStatus.message}</p>}

            </footer>            
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

