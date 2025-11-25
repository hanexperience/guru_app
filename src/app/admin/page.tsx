'use client'; 
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { type Session } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { User, CheckCircle, Clock } from 'lucide-react'
import CuratorManager from './components/CuratorManager';

interface CreatorApplication {
  user_id: string; // Changed from id
  created_at: string;
  public_name: string; // Changed from email
  bio: string;
  instagram_handle: string | null; // Changed from social_link
  // This just needs to be a string, we only fetch pending ones
  application_status: string; 
}
function CreatorApprovalManager({ session }: { session: Session | null }) {
// === END FIX 2 ===

    const [applications, setApplications] = useState<CreatorApplication[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState<string | null>(null); // Store user_id
    

    useEffect(() => {
      const fetchAndLogApplications = async () => {
        setIsLoading(true);
        console.log('--- DEBUG: Attempting to fetch pending creators... ---');

        // === FIX 3: Fetch from 'creators' table where status is 'pending_approval' ===
        const { data, error } = await supabase
          .from('creators')
          .select('user_id, created_at, public_name, bio, instagram_handle, application_status')
          .eq('application_status', 'pending_approval') // Find the ones ready for review
          .order('created_at', { ascending: true });
        // === END FIX 3 ===

        console.log('--- DEBUG: Query Result ---', { data, error });

        if (error) {
          toast.error(`Fetch failed: ${error.message}`);
          console.error("Supabase fetch error:", error);
          setApplications([]);
        } else {
          setApplications(data || []);
        }

        setIsLoading(false);
      };

      fetchAndLogApplications();
    }, []);


const handleApprove = async (userId: string) => {
        setIsProcessing(userId);
        try {
            // === FIX: Call the new Edge Function ===
            const { error } = await supabase.functions.invoke('approve-creator-profile', {
                body: { user_id: userId, approve: true },
            });
            // === END FIX ===

            if (error) throw error;
            toast.success('Creator approved!');
            setApplications(apps => apps.filter(app => app.user_id !== userId));
        } catch (e: any) {
            toast.error(`Approval failed: ${e.message}`);
        } finally {
            setIsProcessing(null);
        }
    };
    
    const handleReject = async (userId: string) => {
        if (!confirm("Are you sure you want to reject this creator? This cannot be undone.")) {
            return;
        }
        setIsProcessing(userId);
        try {
            // === FIX: Call the new Edge Function ===
            const { error } = await supabase.functions.invoke('approve-creator-profile', {
                body: { user_id: userId, approve: false },
            });
            // === END FIX ===

            if (error) throw error;
            toast.success('Creator rejected.');
            setApplications(apps => apps.filter(app => app.user_id !== userId));
        } catch (e: any) {
            toast.error(`Rejection failed: ${e.message}`);
        } finally {
            setIsProcessing(null);
        }
    }

    // ... the rest of your component's return...
    // (Your render logic is correct from the last step)
    return (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            {/* ... header ... */}
            <div className="p-6">
                {isLoading ? (
                    <div className="text-center py-8">Loading applications...</div>
                ) : applications.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                        {/* ... empty state ... */}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {applications.map(app => (
                            <div key={app.user_id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="font-bold text-gray-800">{app.public_name}</p>
                                        <p className="text-sm text-gray-600 mt-2"><strong>Bio:</strong> {app.bio}</p>
                                        {app.instagram_handle && <p className="text-sm text-gray-600 mt-1"><strong>Instagram:</strong> <span className="text-emerald-600">@{app.instagram_handle}</span></p>}
                                        <p className="text-xs text-gray-400 mt-2 flex items-center"><Clock size={12} className="mr-1"/>Submitted: {new Date(app.created_at).toLocaleString()}</p>
                                    </div>
                                    <div className="flex flex-col space-y-2">
                                        <button
                                            onClick={() => handleApprove(app.user_id)}
                                            disabled={isProcessing === app.user_id}
                                            className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait transition-colors"
                                        >
                                            {isProcessing === app.user_id ? '...' : 'Approve'}
                                        </button>
                                        <button
                                            onClick={() => handleReject(app.user_id)}
                                            disabled={isProcessing === app.user_id}
                                            className="px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-wait transition-colors"
                                        >
                                            {isProcessing === app.user_id ? '...' : 'Reject'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
// --- NEW COMPONENT: CookbookAdminCard ---
function CookbookAdminCard({ session }: { session: Session | null }) {

  const [mealId, setMealId] = useState('');
  const [feedback, setFeedback] = useState({ message: '', error: false });
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchConfig = async () => {
      const { data, error } = await supabase.from('dashboard_config').select('displayed_meal_id').limit(1).single();
      if (data) {
        setMealId(data.displayed_meal_id || '');
      }
    };
    fetchConfig();
  }, [supabase]);

  const handleSave = async () => {
    setIsSaving(true);
    setFeedback({ message: 'Saving...', error: false });

    try {
      if (!session) throw new Error("You must be logged in to perform this action.");

      const { error } = await supabase
        .from('dashboard_config')
        .update({ displayed_meal_id: mealId })
        .eq('id', 1); // Assuming a single row with ID 1 for config

      if (error) throw error;

      setFeedback({ message: 'Meal ID updated successfully!', error: false });
    } catch (e: any) {
      setFeedback({ message: e.message || 'Failed to save meal ID.', error: true });
    } finally {
      setIsSaving(false);
    }
  };

  const handleViewAllMeals = () => {
    router.push('/cookbook');
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-4">
        <h3 className="text-xl font-semibold text-white flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.467 9.577 5 8 5c-2.316 0-4.498.922-6 2.5l-.25.25a2 2 0 00-.5 1.5V16c0 1.5 1.5 3 3 3h16c1.5 0 3-1.5 3-3v-6.75a2 2 0 00-.5-1.5l-.25-.25C20.498 5.922 18.316 5 16 5c-1.577 0-2.832.467-4 1.253zM12 6.253V5a1 1 0 011-1h1a1 1 0 011 1v1.253M8 12h8" />
          </svg>
          Cookbook Display Management
        </h3>
        <p className="text-emerald-100 text-sm mt-1">Define which meal appears on the main dashboard.</p>
      </div>
      
      <div className="p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Meal ID to display</label>
          <input 
            type="text" 
            value={mealId} 
            onChange={(e) => setMealId(e.target.value)} 
            placeholder="Enter Meal ID" 
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
          />
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={handleSave} 
            disabled={isSaving} 
            className="flex-1 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isSaving ? 'Saving...' : 'Save Meal ID'}
          </button>
          <button 
            onClick={handleViewAllMeals} 
            className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg transition-colors"
          >
            View All Meals
          </button>
        </div>
        {feedback.message && (
          <p className={`mt-4 text-sm text-center ${feedback.error ? 'text-red-500' : 'text-green-500'}`}>{feedback.message}</p>
        )}
      </div>
    </div>
  );
}

// --- SOCIAL POST MANAGER (Updated) ---
// FIX 2: Accept the session as a prop
function SocialPostManager({ session }: { session: Session | null }) {

  const [links, setLinks] = useState({ instagram_url: '', facebook_url: '', twitter_url: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchLinks = async () => {
      setIsLoading(true);
      const { data, error } = await supabase.from('social_links').select('*');
      if (data) {
        const linksMap = data.reduce((acc, link) => {
          acc[`${link.platform}_url`] = link.url;
          return acc;
        }, {});
        setLinks(prev => ({ ...prev, ...linksMap }));
      }
      setIsLoading(false);
    };
    fetchLinks();
  }, [supabase]);

  // FIX 3: Update handleSave to use the session prop to send an authenticated request
  const handleSave = async () => {
    setIsSaving(true);
    const toastId = toast.loading('Saving links...');
    try {
      if (!session) throw new Error("You must be logged in to save links.");

      const { error } = await supabase.functions.invoke('update-social-links', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        },
        body: links
      });
      if (error) throw error;
      toast.success('Social links updated!', { id: toastId });
    } catch (e: any) {
      toast.error(`Failed to save: ${e.message}`, { id: toastId });
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLinks(prev => ({ ...prev, [name]: value }));
  };
  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-4">
        <h3 className="text-xl font-semibold text-white flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2h4a1 1 0 011 1v1a1 1 0 01-1 1h-1v13a2 2 0 01-2 2H6a2 2 0 01-2-2V7H3a1 1 0 01-1-1V5a1 1 0 011-1h4z" />
          </svg>
          Social Media Management
        </h3>
        <p className="text-emerald-100 text-sm mt-1">Update promotional post links across platforms</p>
      </div>
      
      {isLoading ? (
        <div className="p-6 text-center">
          <div className="inline-flex items-center text-gray-600">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Loading current links...
          </div>
        </div>
      ) : (
        <div className="p-6 space-y-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Instagram Post URL</label>
              <input 
                type="text" 
                name="instagram_url" 
                value={links.instagram_url} 
                onChange={handleInputChange} 
                placeholder="https://instagram.com/p/..." 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Facebook Post URL</label>
              <input 
                type="text" 
                name="facebook_url" 
                value={links.facebook_url} 
                onChange={handleInputChange} 
                placeholder="https://facebook.com/..." 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">X (Twitter) Post URL</label>
              <input 
                type="text" 
                name="twitter_url" 
                value={links.twitter_url} 
                onChange={handleInputChange} 
                placeholder="https://x.com/..." 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>
          
          <button 
            onClick={handleSave} 
            disabled={isSaving} 
            className="w-full px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isSaving ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Save Social Links
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// --- PRODUCT LIST MODAL COMPONENT ---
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

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-4">
          <h3 className="text-xl font-bold text-white">Products in "{category.name}"</h3>
          <p className="text-emerald-100 text-sm mt-1">Viewing {store} products</p>
        </div>
        
        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50">
          <button 
            onClick={() => setActiveTab('recursive')} 
            className={`flex-1 px-6 py-3 font-medium text-sm transition-colors ${
              activeTab === 'recursive' 
                ? 'bg-white text-emerald-600 border-b-2 border-emerald-500' 
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            All Products ({category.product_count ?? 0})
          </button>
          <button 
            onClick={() => setActiveTab('direct')} 
            className={`flex-1 px-6 py-3 font-medium text-sm transition-colors ${
              activeTab === 'direct' 
                ? 'bg-white text-emerald-600 border-b-2 border-emerald-500' 
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            Direct Level ({directProducts.length})
          </button>
        </div>

        <div className="p-6 max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="text-center py-8">
              <svg className="animate-spin h-8 w-8 text-emerald-500 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="text-gray-600 mt-2">Loading products...</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(activeTab === 'recursive' ? products : directProducts).length > 0 
                ? (activeTab === 'recursive' ? products : directProducts).map((p, i) => (
                    <div key={i} className="px-4 py-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors">
                      <span className="text-gray-800 text-sm">{p.product_name}</span>
                    </div>
                  )) 
                : (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p className="text-gray-500">No products found in this category</p>
                  </div>
                )
              }
            </div>
          )}
        </div>
        
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <button 
            onClick={onClose} 
            className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// --- CATEGORY MODERATOR COMPONENT ---
function CategoryModerator({ onBlacklistSuccess }: { onBlacklistSuccess: () => void }) {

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
      
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            Category Moderation
          </h2>
          <p className="text-emerald-100 text-sm mt-1">Manage product categories and blacklist unwanted items</p>
        </div>

        <div className="p-6">
          {/* Store and Category Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Store</label>
              <select 
                onChange={(e) => setStore(e.target.value as Vendor)} 
                value={store} 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
              >
                <option value="woolworths">Woolworths</option>
                <option value="coles">Coles</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
              <select 
                onChange={(e) => setSelectedDepartmentId(Number(e.target.value) || null)} 
                value={selectedDepartmentId ?? ''} 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
              >
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select 
                onChange={(e) => setSelectedCategoryId(Number(e.target.value) || null)} 
                value={selectedCategoryId ?? ''} 
                disabled={!selectedDepartmentId} 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sub-category</label>
              <select 
                onChange={(e) => setSelectedSubCategoryId(Number(e.target.value) || null)} 
                value={selectedSubCategoryId ?? ''} 
                disabled={!selectedCategoryId} 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">All Sub-categories</option>
                {subCategories.map(sc => <option key={sc.id} value={sc.id}>{sc.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Segment</label>
              <select 
                onChange={(e) => setSelectedSegmentId(Number(e.target.value) || null)} 
                value={selectedSegmentId ?? ''} 
                disabled={!selectedSubCategoryId} 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">All Segments</option>
                {segments.map(seg => <option key={seg.id} value={seg.id}>{seg.name}</option>)}
              </select>
            </div>
          </div>

          {/* Feedback Message */}
          {feedback.message && (
            <div className={`p-4 mb-4 rounded-lg ${
              feedback.error 
                ? 'bg-red-50 border border-red-200 text-red-800' 
                : 'bg-green-50 border border-green-200 text-green-800'
            }`}>
              <div className="flex items-center">
                {feedback.error ? (
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
                {feedback.message}
              </div>
            </div>
          )}

          {/* Categories Display */}
          <div className="bg-gray-50 rounded-lg border border-gray-200 min-h-[300px]">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <svg className="animate-spin h-8 w-8 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            ) : (
              <div className="p-4">
                {displayCategories.length > 0 ? (
                  <div className="space-y-2">
                    {displayCategories.map((cat) => (
                      <div 
                        key={cat.id} 
                        className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:border-emerald-300 hover:shadow-md transition-all group"
                      >
                        <div 
                          className="flex items-center cursor-pointer flex-1"
                          onClick={() => handleCategoryClick(cat)}
                        >
                          <span className="font-medium text-gray-900 group-hover:text-emerald-600 transition-colors">{cat.name}</span>
                          <span className="ml-3 px-2 py-1 text-xs bg-emerald-100 text-emerald-700 rounded-full font-medium">
                            {cat.product_count} products
                          </span>
                        </div>
                        <button 
                          onClick={() => handleBlacklist(cat.id, cat.name)} 
                          className="ml-4 px-3 py-1 text-xs bg-red-500 hover:bg-red-600 text-white rounded-md font-medium transition-colors flex items-center"
                        >
                          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 012 0v4a1 1 0 11-2 0V7zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V7a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          Blacklist
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    <p className="text-gray-500 font-medium">No categories to display</p>
                    <p className="text-gray-400 text-sm">Select filters above to browse categories</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// --- BLACKLIST MANAGER COMPONENT ---
function BlacklistManager({ refreshKey, onRestoreSuccess }: { refreshKey: number, onRestoreSuccess: () => void }) {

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
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-4">
        <h2 className="text-xl font-bold text-white flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728" />
          </svg>
          Blacklisted Categories
        </h2>
        <p className="text-red-100 text-sm mt-1">Manage blocked categories and restore when needed</p>
      </div>

      <div className="p-6">
        <div className="bg-gray-50 rounded-lg border border-gray-200 min-h-[200px]">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <svg className="animate-spin h-8 w-8 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          ) : (
            <div className="p-4">
              {blacklist.length > 0 ? (
                <div className="space-y-2">
                  {blacklist.map((item) => (
                    <div 
                      key={item.id} 
                      className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:border-red-300 hover:shadow-md transition-all"
                    >
                      <span className="font-medium text-gray-900">{item.name}</span>
                      <button 
                        onClick={() => handleRestore(item)} 
                        className="px-3 py-1 text-xs bg-green-500 hover:bg-green-600 text-white rounded-md font-medium transition-colors flex items-center"
                      >
                        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                        </svg>
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-gray-500 font-medium">No blacklisted categories</p>
                  <p className="text-gray-400 text-sm">All categories are currently active</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}



// --- USER MANAGEMENT FORM ---
function UserAdminForm() {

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


// --- MAIN ADMIN PAGE COMPONENT (Final Version) ---
export default function AdminPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // FIX: State and function to trigger data refresh in child components
  const [refreshKey, setRefreshKey] = useState(0);
  const handleRefresh = () => setRefreshKey(k => k + 1);

  // Effect 1: Listen for auth changes to get the session.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => { subscription.unsubscribe(); };
  }, []);

  // Effect 2: Verify if the user in the session is an admin.
  useEffect(() => {
    // If the session object isn't determined yet, do nothing.
    if (session === undefined) return;

    // If the session is null, the user is logged out.
    if (session === null) {
      setLoading(false);
      router.push('/auth/login');
      return;
    }

    // A session exists, so let's verify their role on the server.
    const verifyAdmin = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('verify-admin-status');
        if (error) throw error;

        if (data.isAdmin) {
          setIsAdmin(true);
        } else {
          toast.error("You don't have permission to view this page.");
          router.push('/dashboard');
        }
      } catch (e: any) {
        toast.error(`Authorization Error: ${e.message}`);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    
    verifyAdmin();

  }, [session, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <p className="text-white text-lg">Verifying admin access...</p>
      </div>
    );
  }
  
  return isAdmin ? (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">Admin Dashboard</h1>
          <p className="mt-2 text-sm text-gray-400">Welcome, {session?.user?.email}.</p>
        </header>
        <main className="space-y-8">
          <CuratorManager />
          <CreatorApprovalManager session={session} />
          <SocialPostManager session={session} />
          <CookbookAdminCard session={session} />
          <CategoryModerator onBlacklistSuccess={handleRefresh} />
          <BlacklistManager refreshKey={refreshKey} onRestoreSuccess={handleRefresh} />
          <UserAdminForm session={session} />
        </main>
      </div>
    </div>
  ) : null;
}