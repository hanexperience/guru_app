// app/admin/page.tsx
'use client'; 

import { useEffect, useState, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useRouter } from 'next/navigation';

// --- TYPES ---
type Vendor = "woolworths" | "coles";
interface ApiCategory { id: number; name: string; product_count?: number; }
interface BlocklistItem { id: number; name: string; }
interface Product { product_name: string; }
type ModalTab = 'recursive' | 'direct';

// --- NEW PRODUCT LIST MODAL COMPONENT ---
function ProductListModal({ isOpen, onClose, category, store, isLoading, products, directProducts }: { 
  isOpen: boolean, 
  onClose: () => void, 
  category: ApiCategory | null,
  store: Vendor,
  isLoading: boolean,
  products: Product[],
  directProducts: Product[]
}) {
  if (!isOpen || !category) return null;
  const [activeTab, setActiveTab] = useState<ModalTab>('recursive');

  const tabStyle = "px-4 py-2 font-semibold rounded-t-lg";
  const activeTabStyle = "bg-gray-700 text-white";
  const inactiveTabStyle = "bg-gray-800 text-gray-400 hover:bg-gray-700/50";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
        <h3 className="text-lg font-bold mb-4">Products in "{category.name}"</h3>
        
        {/* Tabs */}
        <div className="flex border-b border-gray-700">
          <button onClick={() => setActiveTab('recursive')} className={`${tabStyle} ${activeTab === 'recursive' ? activeTabStyle : inactiveTabStyle}`}>
            All Products ({category.product_count ?? 0})
          </button>
          <button onClick={() => setActiveTab('direct')} className={`${tabStyle} ${activeTab === 'direct' ? activeTabStyle : inactiveTabStyle}`}>
            Directly in this Level ({directProducts.length})
          </button>
        </div>

        <div className="bg-gray-700/50 rounded-b-md p-2 max-h-80 overflow-y-auto">
          {isLoading ? <p className="text-center text-gray-400">Loading...</p> : (
            <ul className="space-y-1">
              {(activeTab === 'recursive' ? products : directProducts).length > 0 
                ? (activeTab === 'recursive' ? products : directProducts).map((p, i) => (
                    <li key={i} className="text-sm text-gray-300 p-1">{p.product_name}</li>
                  )) 
                : <li className="text-center text-gray-400">No products found.</li>
              }
            </ul>
          )}
        </div>
        <button onClick={onClose} className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
          Close
        </button>
      </div>
    </div>
  );
}


// --- CATEGORY MODERATOR COMPONENT ---
function CategoryModerator({ onBlacklistSuccess }: { onBlacklistSuccess: () => void }) {
  const supabase = createClientComponentClient();
  const [feedback, setFeedback] = useState({ message: '', error: false });
  const [store, setStore] = useState<Vendor>('woolworths');
  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]);
  const [segments, setSegments] = useState<ApiCategory[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
  const [displayCategories, setDisplayCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(false);

  // State for the new modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalProducts, setModalProducts] = useState<Product[]>([]);
  const [modalDirectProducts, setModalDirectProducts] = useState<Product[]>([]);
  const [selectedCategoryForModal, setSelectedCategoryForModal] = useState<ApiCategory | null>(null);
  const [isModalLoading, setIsModalLoading] = useState(false);


  const fetchCategoriesByLevel = useCallback(async (level: number, parentId?: number | null) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('get-categories-by-level', {
        body: { store, level, parent_id: parentId }
      });
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.error(`Failed to fetch level ${level} categories:`, e);
      return [];
    } finally {
      setLoading(false);
    }
  }, [store, supabase]);

  useEffect(() => { fetchCategoriesByLevel(0).then(data => { setDepartments(data); setSelectedDepartmentId(null); }); }, [store, fetchCategoriesByLevel]);
  useEffect(() => { if (selectedDepartmentId) { fetchCategoriesByLevel(1, selectedDepartmentId).then(setCategories); } else { setCategories([]); } setSelectedCategoryId(null); }, [selectedDepartmentId, fetchCategoriesByLevel]);
  useEffect(() => { if (selectedCategoryId) { fetchCategoriesByLevel(2, selectedCategoryId).then(setSubCategories); } else { setSubCategories([]); } setSelectedSubCategoryId(null); }, [selectedCategoryId, fetchCategoriesByLevel]);
  useEffect(() => { if (selectedSubCategoryId) { fetchCategoriesByLevel(3, selectedSubCategoryId).then(setSegments); } else { setSegments([]); } setSelectedSegmentId(null); }, [selectedSubCategoryId, fetchCategoriesByLevel]);
  
  useEffect(() => {
    if (selectedSegmentId) setDisplayCategories(segments.filter(seg => seg.id === selectedSegmentId));
    else if (selectedSubCategoryId) setDisplayCategories(segments);
    else if (selectedCategoryId) setDisplayCategories(subCategories);
    else if (selectedDepartmentId) setDisplayCategories(categories);
    else setDisplayCategories(departments);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId, selectedSegmentId, departments, categories, subCategories, segments]);

  const handleBlacklist = async (categoryId: number, categoryName: string) => {
    const confirmation = prompt(`Type DELETE to blacklist "${categoryName}".\n\nTo also delete all products in this category, type DELETE PRODUCTS.`);
    if (confirmation !== 'DELETE' && confirmation !== 'DELETE PRODUCTS') {
      return;
    }
    
    const deleteProducts = confirmation === 'DELETE PRODUCTS';

    try {
      const { data, error } = await supabase.functions.invoke('blacklist-category', { 
        body: { 
          category_id: categoryId,
          delete_products: deleteProducts 
        } 
      });
      if (error) throw error;
      setFeedback({ message: data.message, error: false });
      onBlacklistSuccess();
      // Refresh current view
      if (selectedSubCategoryId) { const current = selectedSubCategoryId; setSelectedSubCategoryId(null); setTimeout(() => setSelectedSubCategoryId(current), 0); }
      else if (selectedCategoryId) { const current = selectedCategoryId; setSelectedCategoryId(null); setTimeout(() => setSelectedCategoryId(current), 0); }
      else if (selectedDepartmentId) { const current = selectedDepartmentId; setSelectedDepartmentId(null); setTimeout(() => setSelectedDepartmentId(current), 0); }
      else { const current = store; setStore(store === 'coles' ? 'woolworths' : 'coles'); setTimeout(() => setStore(current), 0); }
    } catch (e: any) {
      setFeedback({ message: e.message, error: true });
    }
  };

  const handleCategoryClick = async (category: ApiCategory) => {
    setSelectedCategoryForModal(category);
    setIsModalOpen(true);
    setIsModalLoading(true);
    setModalProducts([]);
    setModalDirectProducts([]);

    try {
      // Fetch both sets of products in parallel
      const [recursiveRes, directRes] = await Promise.all([
        supabase.functions.invoke('get-products-in-category', { body: { category_id: category.id, store_vendor: store } }),
        supabase.functions.invoke('get-products-in-category-direct', { body: { category_id: category.id, store_vendor: store } })
      ]);

      if (recursiveRes.error) throw recursiveRes.error;
      if (directRes.error) throw directRes.error;

      setModalProducts(recursiveRes.data);
      setModalDirectProducts(directRes.data);

    } catch (e) {
      console.error("Failed to fetch products for modal:", e);
    } finally {
      setIsModalLoading(false);
    }
  };

  return (
    <>
      <ProductListModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        category={selectedCategoryForModal}
        store={store}
        isLoading={isModalLoading}
        products={modalProducts}
        directProducts={modalDirectProducts}
      />
      <div className="p-4 rounded-lg bg-gray-800 border border-gray-700">
        <h2 className="text-xl font-bold mb-4">Category Moderation</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <select onChange={(e) => setStore(e.target.value as Vendor)} value={store} className="w-full p-2 border rounded-md bg-gray-700 border-gray-600">
            <option value="woolworths">Woolworths</option>
            <option value="coles">Coles</option>
          </select>
          <select onChange={(e) => setSelectedDepartmentId(Number(e.target.value) || null)} value={selectedDepartmentId ?? ''} className="w-full p-2 border rounded-md bg-gray-700 border-gray-600">
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select onChange={(e) => setSelectedCategoryId(Number(e.target.value) || null)} value={selectedCategoryId ?? ''} disabled={!selectedDepartmentId} className="w-full p-2 border rounded-md bg-gray-700 border-gray-600 disabled:opacity-50">
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select onChange={(e) => setSelectedSubCategoryId(Number(e.target.value) || null)} value={selectedSubCategoryId ?? ''} disabled={!selectedCategoryId} className="w-full p-2 border rounded-md bg-gray-700 border-gray-600 disabled:opacity-50">
            <option value="">All Sub-categories</option>
            {subCategories.map(sc => <option key={sc.id} value={sc.id}>{sc.name}</option>)}
          </select>
          <select onChange={(e) => setSelectedSegmentId(Number(e.target.value) || null)} value={selectedSegmentId ?? ''} disabled={!selectedSubCategoryId} className="w-full p-2 border rounded-md bg-gray-700 border-gray-600 disabled:opacity-50">
            <option value="">All Segments</option>
            {segments.map(seg => <option key={seg.id} value={seg.id}>{seg.name}</option>)}
          </select>
        </div>
        {feedback.message && <div className={`p-2 mb-4 rounded text-center ${feedback.error ? 'bg-red-500/20' : 'bg-green-500/20'}`}>{feedback.message}</div>}
        <div className="p-2 rounded-md bg-gray-700/50 min-h-[200px]">
          {loading ? <div className="text-center p-4">Loading...</div> : (
            <ul className="space-y-1">
              {displayCategories.length > 0 ? displayCategories.map((cat) => (
                <li key={cat.id} className="flex justify-between items-center p-2 rounded hover:bg-gray-600">
                  <div className="flex items-center cursor-pointer" onClick={() => handleCategoryClick(cat)}>
                    <span>{cat.name}</span>
                    <span className="ml-2 text-xs bg-gray-600 text-gray-300 px-2 py-0.5 rounded-full">
                      {cat.product_count}
                    </span>
                  </div>
                  <button onClick={() => handleBlacklist(cat.id, cat.name)} className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 rounded">Blacklist</button>
                </li>
              )) : <li className="p-2 text-center text-gray-400">No categories to display.</li>}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

// --- BLACKLIST MANAGER COMPONENT ---
function BlacklistManager({ refreshKey, onRestoreSuccess }: { refreshKey: number, onRestoreSuccess: () => void }) {
  const supabase = createClientComponentClient();
  const [blacklist, setBlacklist] = useState<BlocklistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlacklist = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('category_blocklist').select('id, name').order('name');
      if (data) setBlacklist(data);
      setLoading(false);
    };
    fetchBlacklist();
  }, [supabase, refreshKey]);

  const handleRestore = async (item: BlocklistItem) => {
    if (!confirm(`Are you sure you want to restore "${item.name}" to the category list?`)) return;
    await supabase.functions.invoke('restore-category', { body: { blocklist_id: item.id } });
    setBlacklist(current => current.filter(i => i.id !== item.id));
    onRestoreSuccess();
  };

  return (
    <div className="mt-8 p-4 rounded-lg bg-gray-800 border border-gray-700">
      <h2 className="text-xl font-bold mb-4">Blacklisted Categories</h2>
      <div className="p-2 rounded-md bg-gray-700/50 min-h-[100px]">
        {loading ? <div className="text-center p-4">Loading...</div> : (
          <ul className="space-y-1">
            {blacklist.length > 0 ? blacklist.map((item) => (
              <li key={item.id} className="flex justify-between items-center p-2 rounded hover:bg-gray-600">
                <span>{item.name}</span>
                <button onClick={() => handleRestore(item)} className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 rounded">Restore</button>
              </li>
            )) : <li className="p-2 text-center text-gray-400">The blacklist is empty.</li>}
          </ul>
        )}
      </div>
    </div>
  );
}


// --- USER MANAGEMENT FORM ---
function UserAdminForm() {
  const supabase = createClientComponentClient();
  const [targetUserId, setTargetUserId] = useState('');
  const [feedback, setFeedback] = useState({ message: '', error: false });

  const handleSetAdminStatus = async (isAdmin: boolean) => {
    if (!targetUserId) { setFeedback({ message: 'Please enter a User UID.', error: true }); return; }
    setFeedback({ message: 'Processing...', error: false });
    const { data, error } = await supabase.functions.invoke('set-admin-claim', { body: { user_id: targetUserId, is_admin: isAdmin } });
    if (error) { setFeedback({ message: error.message, error: true }); }
    else { setFeedback({ message: data.message, error: false }); setTargetUserId(''); }
  };

  return (
    <div className="mt-8 p-4 rounded-lg bg-gray-800 border border-gray-700">
      <h3 className="text-lg font-semibold mb-4">Manage User Roles</h3>
      <div className="space-y-4">
        <input type="text" value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} placeholder="Enter User UID to modify" className="w-full p-2 border rounded-md bg-gray-700 border-gray-600 text-white" />
        <div className="flex space-x-4">
          <button onClick={() => handleSetAdminStatus(true)} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md font-semibold">Make Admin</button>
          <button onClick={() => handleSetAdminStatus(false)} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md font-semibold">Remove Admin</button>
        </div>
        {feedback.message && <p className={`mt-4 text-sm text-center ${feedback.error ? 'text-red-400' : 'text-green-400'}`}>{feedback.message}</p>}
      </div>
    </div>
  );
}


// --- MAIN ADMIN PAGE COMPONENT ---
export default function AdminPage() {
  const supabase = createClientComponentClient();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => setRefreshKey(k => k + 1);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        if (session && session.user.app_metadata?.admin === true) { setUser(session.user); setLoading(false); }
        else if (session) { router.push('/login'); }
      } else if (event === 'SIGNED_OUT') { router.push('/login'); }
    });
    return () => { subscription.unsubscribe(); };
  }, [supabase, router]);

  if (loading) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center"><p className="text-white">Verifying access...</p></div>;
  }

  return user ? (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">Admin Dashboard</h1>
          <p className="mt-2 text-sm text-gray-400">Welcome, {user?.email}.</p>
        </header>
        <main className="space-y-8">
          <CategoryModerator onBlacklistSuccess={handleRefresh} />
          <BlacklistManager refreshKey={refreshKey} onRestoreSuccess={handleRefresh} />
          <UserAdminForm />
        </main>
      </div>
    </div>
  ) : null;
}
