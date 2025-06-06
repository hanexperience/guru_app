"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react"; 
import { motion } from "framer-motion";
import { MessageCircle, Loader } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';

// Import Components
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import SideCart from "./SideCart";
import ChatWindow from "@/components/ChatWindow";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import EnhancedControls from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ShopProduct, ApiCategory } from './ShopProductsSection';
import GlobalPriceComparisonView from "./GlobalPriceComparisonView";
import ShopProductCard from '../components/ShopProductCard';

// --- CONSTANTS ---
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
const SPECIALS_DEPARTMENT_ID = -1;

// --- TYPE DEFINITIONS ---
export type GroceryItem = {
  id: number;
  item_name: string;
  price: number;
  predicted_quantity?: number;
  estimated_next_purchase?: string;
  woolworths_product_id?: string; 
  coles_product_id?: string;    
  category: string;
  image_url?: string;
};
export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

// =================================================================================
// --- MAIN PAGE COMPONENT ---
// =================================================================================
export default function SmartGroceries() {
  // --- SESSION & CORE HOOKS ---
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const { selectedItems, setSelectedItems, vendorFilter: cartVendorFilter, setVendorFilter: setCartVendorFilter, sendToStore, sendToBoth, handleShopProductsUpdate: contextHandleUpdate, setPredictedItemsInContext, setOrderedItemsInContext, } = useCart();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  
  // --- STATE MANAGEMENT ---

  // 1. View Controller State
  const [viewMode, setViewMode] = useState<'predicted' | 'shop' | 'comparison'>("predicted");

  // 2. General App State
  const [error, setError] = useState<string | null>(null);
  const [isSetupLoading, setIsSetupLoading] = useState(true); // Manages setup check loading
  const [showCart, setShowCart] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  // 3. Setup Status State
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [invoicesUploaded, setInvoicesUploaded] = useState(false);
  const [totalInvoices, setTotalInvoices] = useState(0);

  // 4. "My Lists" (Predicted) View State
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(true);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("all");

  // 5. "Shop Online" View State
  const [isShopLoading, setIsShopLoading] = useState(false);
  const [shopProducts, setShopProducts] = useState<ShopProduct[]>([]);
  const [shopVendor, setShopVendor] = useState<Vendor>('woolworths');
  const [shopCurrentPage, setShopCurrentPage] = useState(1);
  const [shopTotalPages, setShopTotalPages] = useState(1);
  const [shopSearchQuery, setShopSearchQuery] = useState("");
  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(SPECIALS_DEPARTMENT_ID);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [activeShopCategoryId, setActiveShopCategoryId] = useState<number | null>(null);
  const [specialsSubFilter, setSpecialsSubFilter] = useState<string>("all_current_specials");
  const [pastOrderProductIds, setPastOrderProductIds] = useState<Set<string>>(new Set());
  const [loadingPastOrders, setLoadingPastOrders] = useState(false);

  // --- DERIVED STATE ---
  // This value is now derived from state, not hardcoded.
  const effectiveCompleteSetup = extensionInstalled && onboardingComplete && invoicesUploaded;

  // --- DATA FETCHING & LOGIC ---

  // ✅ RESTORED: Effect for initial setup status
  useEffect(() => {
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      new Promise<boolean>(resolve => {
        function onMsg(e: MessageEvent) { if (e.data?.action === 'extensionLoaded') { window.removeEventListener('message', onMsg); resolve(true); } }
        window.addEventListener('message', onMsg);
        window.postMessage({ action: 'pingExtension' }, '*');
        setTimeout(() => { window.removeEventListener('message', onMsg); resolve(false); }, 500);
      }),
      supabase.from('users').select('onboarding_complete').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId),
    ]).then(([extInstalled, { data: prefsData }, { count: invCount }]) => {
      setExtensionInstalled(extInstalled);
      setOnboardingComplete(!!prefsData?.onboarding_complete);
      const hasInvoices = (invCount ?? 0) > 0;
      setInvoicesUploaded(hasInvoices);
      setTotalInvoices(invCount ?? 0);
    }).catch(err => {
      console.error("Error bootstrapping setup:", err);
      setError("Could not verify your setup status.");
    }).finally(() => {
      // ✅ THIS IS THE CRITICAL LINE THAT FIXES THE SPINNER
      setIsSetupLoading(false);
    });
  }, [userId]);
  
  // Effect to fetch "My Lists" data
  useEffect(() => {
    if (!userId) return;
    setIsLoadingGroceries(true);
    fetch(`${API_URL}/login`, { method: "POST", credentials: "include", body: JSON.stringify({ user_id: userId }) })
      .then(() => Promise.all([
        fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" }),
        fetch(`${API_URL}/get_ordered_groceries`, { credentials: "include" }),
      ])).then(async ([predRes, ordRes]) => {
        const { predicted_groceries } = await predRes.json();
        const { ordered_groceries } = await ordRes.json();
        setGroceries(predicted_groceries || {});
        setOrderedGroceries(ordered_groceries || {});
      }).catch(e => setError(e.message)).finally(() => setIsLoadingGroceries(false));
  }, [userId]);

  // Effect to fetch past order product IDs
  useEffect(() => {
    if (!userId) return;
    setLoadingPastOrders(true);
    supabase.from('grocery_items').select('woolworths_product_id, coles_product_id').eq('user_id', userId)
      .then(({ data, error }) => {
        if (error) throw error;
        const ids = new Set<string>();
        data?.forEach(item => {
          if (item.woolworths_product_id) ids.add(item.woolworths_product_id);
          if (item.coles_product_id) ids.add(item.coles_product_id);
        });
        setPastOrderProductIds(ids);
      }).catch(err => console.error("Error fetching past orders:", err)).finally(() => setLoadingPastOrders(false));
  }, [userId, shopVendor]);
  
  // Shop Data Fetching Logic
  const resetShopFilters = useCallback(() => {
    setSelectedDepartmentId(SPECIALS_DEPARTMENT_ID);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setShopSearchQuery("");
    setShopCurrentPage(1);
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/categories?level=0&store=${shopVendor}`).then(res => res.json()).then(data => {
      setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...(data || [])]);
      resetShopFilters();
    });
  }, [shopVendor, resetShopFilters]);

  useEffect(() => {
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID) { setCategories([]); setSelectedCategoryId(null); return; }
    fetch(`${API_URL}/api/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`).then(res => res.json()).then(data => setCategories(data || []));
    setSelectedCategoryId(null);
  }, [selectedDepartmentId, shopVendor]);

  useEffect(() => {
    if (selectedCategoryId === null) { setSubCategories([]); setSelectedSubCategoryId(null); return; }
    fetch(`${API_URL}/api/categories?parent_id=${selectedCategoryId}&store=${shopVendor}`).then(res => res.json()).then(data => setSubCategories(data || []));
    setSelectedSubCategoryId(null);
  }, [selectedCategoryId, shopVendor]);

  useEffect(() => {
    let activeId = null;
    if (selectedDepartmentId !== SPECIALS_DEPARTMENT_ID) {
      if (selectedSubCategoryId !== null) activeId = selectedSubCategoryId;
      else if (selectedCategoryId !== null) activeId = selectedCategoryId;
      else if (selectedDepartmentId !== null) activeId = selectedDepartmentId;
    }
    setActiveShopCategoryId(activeId);
    setShopCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

// Main Effect to fetch shop products based on all filters
  useEffect(() => {
    setIsShopLoading(true);
    const limit = 20;
    let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;
    const isShowingSpecials = selectedDepartmentId === SPECIALS_DEPARTMENT_ID;

    if (isShowingSpecials) {
      url += '&on_special=true';
      if (specialsSubFilter === 'on_my_past_orders' && pastOrderProductIds.size > 0) {
        url += `&past_order_ids=${Array.from(pastOrderProductIds).join(',')}`;
      }
    } else {
      if (shopSearchQuery) url += `&query=${encodeURIComponent(shopSearchQuery)}`;
      if (activeShopCategoryId) url += `&category_db_id=${activeShopCategoryId}`;
    }

    fetch(url)
      .then(res => res.json())
      .then(data => {
        const mappedProducts: ShopProduct[] = (data.results || []).map((p: any) => ({ ...p, vendor: shopVendor }));
        setShopProducts(mappedProducts);
        
        // Safely call the context update function via the ref
        if (contextUpdater.current) {
          contextUpdater.current(mappedProducts, shopVendor);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setIsShopLoading(false));

  // The dependency array no longer includes the unstable context function, fixing the loop.
  }, [shopVendor, shopCurrentPage, activeShopCategoryId, shopSearchQuery, specialsSubFilter, pastOrderProductIds]);

  // --- HANDLERS ---
  const handleQuantityChange = useCallback((id: number, delta: number, price: number) => {
    setSelectedItems(prev => ({ ...prev, [id]: { quantity: Math.max(0, (prev[id]?.quantity || 0) + delta), price } }));
  }, [setSelectedItems]);
  const handleShopCategoryChange = useCallback((level: number, id: number | null) => {
    setShopSearchQuery("");
    if (level === 0) setSelectedDepartmentId(id);
    else if (level === 1) setSelectedCategoryId(id);
    else if (level === 2) setSelectedSubCategoryId(id);
  }, []);
  const handleSearchSubmit = useCallback((query: string) => {
    setShopSearchQuery(query);
    setSelectedDepartmentId(null);
  }, []);
  const selectAllItems = () => { /* your logic */ };
  const clearAllItems = () => setSelectedItems({});
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  const toggleCart = () => setShowCart(prev => !prev);

  // --- MEMOIZED VALUES FOR RENDERING ---
    const predictedItemsFlat: GroceryItem[] = useMemo(
    () => Object.values(groceries ?? {}).flat().filter((item): item is GroceryItem => !!item?.id),
    [groceries]
  );
   const orderedItemsFlat: GroceryItem[] = useMemo(
    () => Object.values(orderedGroceries ?? {}).flat().filter((item): item is GroceryItem => !!item?.id),
    [orderedGroceries]
  );

  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === 'All Past Orders';

  const filteredItems = useMemo(() => {
    if (viewMode !== 'predicted') return [];
    const isPast = filteredCategory === 'All Past Orders';
    const isDefault = filteredCategory === 'all' || filteredCategory === 'Next Shop Prediction';
    const source = isPast ? orderedItemsFlat : predictedItemsFlat;
    let items = (isDefault || isPast) ? source : source.filter(i => i.category === filteredCategory);
    if (predictedVendorFilter !== 'all') {
      items = items.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id);
    }
    return items;
  }, [viewMode, filteredCategory, predictedVendorFilter, predictedItemsFlat, orderedItemsFlat]);

  const groupedItems = useMemo(() => filteredItems.reduce((acc, item) => {
    const cat = item.category || "Uncategorized";
    (acc[cat] = acc[cat] || []).push(item);
    return acc;
  }, {} as Record<string, GroceryItem[]>), [filteredItems]);
  
  const predictedCategories = useMemo(() => Array.from(new Set(["all", "Next Shop Prediction", "All Past Orders", ...Object.keys(groceries)])).filter(Boolean), [groceries]);
  const allProductsForCart: GroceryItem[] = useMemo(() => {
    const uniqueMap: Record<number, GroceryItem> = {};
    [...predictedItemsFlat, ...orderedItemsFlat, ...shopProducts.map(p => ({...p, id: p.db_id, item_name: p.product_name, category: p.category_path || ''}))].forEach(item => {
      if (item.id !== undefined && !uniqueMap[item.id]) { uniqueMap[item.id] = item; }
    });
    return Object.values(uniqueMap);
  }, [predictedItemsFlat, orderedItemsFlat, shopProducts]);

    useEffect(() => {
    if (predictedItemsFlat.length > 0) {
        setPredictedItemsInContext(predictedItemsFlat);
    }
  }, [predictedItemsFlat, setPredictedItemsInContext]);

  // This useEffect now runs AFTER orderedItemsFlat has been created
  useEffect(() => {
    if (orderedItemsFlat.length > 0) {
        setOrderedItemsInContext(orderedItemsFlat);
    }
  }, [orderedItemsFlat, setOrderedItemsInContext]);
  // --- RENDER HELPER FUNCTIONS ---
  const renderPredictedView = () => (
    filteredItems.length === 0 ? (
      <div className="text-center py-16 text-gray-500">No items match your filters.</div>
    ) : (
      Object.keys(groupedItems).map(category => (
        <section key={category} className="mb-8">
          <h2 className="text-xl font-semibold mb-4 capitalize">{category.replace(/_/g, " ")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {groupedItems[category].map(item => <ShopProductCard key={item.id} {...item} price={item.price || 0} product_name={item.item_name} onQuantityChange={handleQuantityChange} selectedQuantity={selectedItems[item.id]?.quantity || 0} theme={theme} woolworths={!!item.woolworths_product_id} coles={!!item.coles_product_id} />)}
          </div>
        </section>
      ))
    )
  );
  const renderShopView = () => (
    <ShopProductsSection
      products={shopProducts}
      isLoading={isShopLoading}
      theme={theme}
      selectedItems={selectedItems}
      onQuantityChange={handleQuantityChange}
      currentPage={shopCurrentPage}
      totalPages={shopTotalPages}
      onPageChange={setShopCurrentPage}
    />
  );

  const contextUpdater = useRef(contextHandleUpdate);
  useEffect(() => {
    contextUpdater.current = contextHandleUpdate;
  }, [contextHandleUpdate]);
  
  // --- MAIN RETURN STATEMENT ---
  if (sessionLoading || isSetupLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} onCartClick={toggleCart} cartCount={Object.keys(selectedItems).length} />
      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <Sidebar theme={theme} userName={"User"} stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }} />
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-7xl mx-auto">
            {effectiveCompleteSetup ? (
              <>
                <EnhancedControls
                  listView={viewMode} setListView={setViewMode} theme={theme}
                  filteredCategory={filteredCategory} setFilteredCategory={setFilteredCategory}
                  predictedCategories={predictedCategories} handleSelectAll={selectAllItems}
                  handleSelectNone={clearAllItems} predictedVendorFilter={predictedVendorFilter}
                  setPredictedVendorFilter={setPredictedVendorFilter} isPastOrdersView={isPastOrdersView}
                  shopVendor={shopVendor} setShopVendor={setShopVendor} departments={departments}
                  categories={categories} subCategories={subCategories}
                  selectedDepartmentId={selectedDepartmentId} selectedCategoryId={selectedCategoryId}
                  selectedSubCategoryId={selectedSubCategoryId} onShopCategoryChange={handleShopCategoryChange}
                  specialsSubFilter={specialsSubFilter} onSpecialsSubFilterChange={setSpecialsSubFilter}
                  onSearchSubmit={handleSearchSubmit} pastOrderProductIds={pastOrderProductIds}
                  loadingPastOrders={loadingPastOrders} userId={userId}
                />
                
                {viewMode === 'predicted' && (isLoadingGroceries ? <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div> : renderPredictedView())}
                {viewMode === 'shop' && renderShopView()}
                {viewMode === 'comparison' && <GlobalPriceComparisonView items={[]} catalog={[]} selectedItems={{}} comparisons={{}} onToggle={()=>{}} theme={theme} onBack={() => setViewMode("predicted")} />}
              </>
            ) : (
              <SmartSetupSteps
                extensionInstalled={extensionInstalled}
                onboardingComplete={onboardingComplete}
                invoicesUploaded={invoicesUploaded}
                totalInvoices={totalInvoices}
                onUploadClick={()=>{}} onGuideClick={()=>{}} onRefresh={()=>{}}
              />
            )}
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
      </div>
      <ChatWindow isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} handleChatSubmit={()=>{}} chatInput={""} setChatInput={()=>{}} chatResponse={""} chatLoading={false} />
    </div>
  );
}