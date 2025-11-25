// page.tsx

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  CreditCard,
  Trash2,
  Save,
  AlertTriangle,
  ExternalLink,
  Edit,
  ChevronDown,
  ForkAndKnife,
  ShoppingBasket,
  Leaf,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import ConfirmationModal from "../components/ConfirmationModal";
import NavBar from "../components/Header";
import { supabase } from "@/lib/supabaseClient";
import useSupabaseSession from "@/lib/useSupabaseSession";
import { API_URL } from "@/lib/config";
import AvatarUploader from '../components/AvatarUploader';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import CustomLoader from '../components/CustomLoader';
import { Browser } from '@capacitor/browser';
import MobileProfileLayout from '../components/MobileProfileLayout';
import { toast } from "react-hot-toast";
// --- Helper Components ---

const SettingsCard = ({ icon, title, description, children }) => (
  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm">
    <div className="p-6 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-4">
        <div className="bg-emerald-100 dark:bg-emerald-900/50 p-3 rounded-lg">
          {icon}
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
        </div>
      </div>
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const ActionButton = ({ onClick, children, className = "", isLoading = false }) => (
  <button
    onClick={onClick}
    disabled={isLoading}
    className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all duration-200 ${className}`}
  >
    {isLoading ? <CustomLoader className="mr-3" size={48} speed="fast" /> : children}
  </button>
);

// Correctly moved the Card component definition here
const Card = ({ icon, title, description, children }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4 mb-4">
            <div className="bg-emerald-100 dark:bg-emerald-900/50 p-2 rounded-full text-emerald-600 dark:text-emerald-400">
                {icon}
            </div>
            <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
            </div>
        </div>
        {children}
    </div>
);



const DetailedProfileForm = ({ formData, setFormData, handleMultiSelectToggle }) => {
  const dietaryOptions = ["Vegetarian", "Vegan", "Gluten-Free", "Dairy-Free", "Kosher", "Halal", "Nut-Free", "Pescatarian", "Low-Carb", "Keto", "None"];

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      className="overflow-hidden"
    >
      <div className="space-y-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        
        <Card 
          icon={<User size={20} />} 
          title="Dietary Preferences" 
          description="This helps us find recipes and specials that fit your lifestyle."
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {dietaryOptions.map((diet) => (
                  <button
                      key={diet}
                      onClick={() => handleMultiSelectToggle('dietary_needs', diet)}
                      className={`p-3 rounded-lg text-sm font-medium transition-colors shadow-sm ${
                          formData.dietary_needs.includes(diet)
                              ? 'bg-emerald-600 text-white shadow-md'
                              : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white'
                      }`}
                  >
                      {diet}
                  </button>
              ))}
          </div>
        </Card>

        <Card 
            icon={<Leaf size={20} />} 
            title="Food Waste" 
            description="Help us help you reduce waste with personalized tips and tracking."
        >
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">How important is reducing food waste to you?</label>
            <select
                value={formData.food_waste_frequency}
                onChange={e => setFormData({ ...formData, food_waste_frequency: e.target.value })}
                className="w-full p-3 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white"
            >
                <option value="">Select Importance...</option>
                <option value="Very">Very</option>
                <option value="Kind of Important">Kind of Important</option>
                <option value="Not Important">Not Important</option>
            </select>
        </Card>

      </div>
    </motion.div>
  );
};

// --- Main Page Component ---

export default function ProfilePage() {
  const router = useRouter();
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const [formData, setFormData] = useState({
    user_nickname: "",
    bio: "",
    location: "",
    avatar_url: "",
    specials_importance: "",
    usual_shops: [] as string[],
    food_waste_frequency: "",
    dietary_needs: [] as string[] 
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isSocialLogin, setIsSocialLogin] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [isEditingDetails, setIsEditingDetails] = useState(false); 
  const [isDeleting, setIsDeleting] = useState(false); 
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [subscriptionProvider, setSubscriptionProvider] = useState<string | null>(null);
  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';
  
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as "light" | "dark") || "light";
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.className = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

useEffect(() => {
    // 1. Wait for the session to finish loading
    if (sessionLoading) {
      return; 
    }

    // 2. AFTER loading, check if a user exists
    if (!userId) {
      // 2a. No user, redirect to login
      router.replace('/auth/login');
      return;
    }

    // 2b. User exists, fetch their profile
    const fetchProfile = async () => {
      // setLoading(true) is already the default, but this
      // ensures it's set if we ever re-trigger this effect.
      setLoading(true); 
      
      const { data, error } = await supabase
        .from("users")
        .select("user_nickname, avatar_url, location, bio, specials_importance, usual_shops, food_waste_frequency, dietary_needs, subscription_status, trial_ends_at, subscription_provider")
        .eq("user_id", userId)
        .single();

      if (data) {
        setFormData({
          user_nickname: data.user_nickname || "",
          avatar_url: data.avatar_url || "",
          bio:data.bio || "",
          location: data.location || "",
          specials_importance: data.specials_importance || "",
          usual_shops: data.usual_shops || [],
          food_waste_frequency: data.food_waste_frequency || "",
          dietary_needs: data.dietary_needs || [] 
        });
        setSubscriptionStatus(data.subscription_status);
        setTrialEndsAt(data.trial_ends_at);
        setSubscriptionProvider(data.subscription_provider);
      }
      
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.app_metadata?.provider === 'google' || user?.app_metadata?.provider === 'facebook') {
          setIsSocialLogin(true);
      }

      setLoading(false); // Profile is loaded, hide the loader
    };

    fetchProfile();

  }, [userId, sessionLoading, router]);
  
  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  // --- ADD THIS FUNCTION HERE ---
  const handleMultiSelectToggle = (key, value) => {
    setFormData(prev => {
      const currentValues = prev[key] || [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value];
      return { ...prev, [key]: newValues };
    });
  };

  const handleSaveProfile = async () => {
    if (!userId || !formData.user_nickname.trim()) return;
    setSaving(true);
    
    try {
      const { error } = await supabase.from('users').update({
        user_nickname: formData.user_nickname,
        location: formData.location,
        bio: formData.bio,
        specials_importance: formData.specials_importance,
        usual_shops: formData.usual_shops,
        food_waste_frequency: formData.food_waste_frequency,
        dietary_needs: formData.dietary_needs,
      }).eq('user_id', userId);

      if (error) throw error;

    } catch (error) {
      console.error("Error saving profile:", error);
    } finally {
      setSaving(false);
    }
  };

const handleManageSubscription = async () => {
    const provider = subscriptionProvider;

    if (provider === 'apple') {
        toast.success("Opening App Store subscription settings...");
        await Browser.open({ url: 'https://apps.apple.com/account/subscriptions' });
        
    } else if (provider === 'stripe') {
        const toastId = toast.loading("Opening billing portal...");
        try {
            // --- THIS IS THE FIX ---
            // 1. Define the public returnUrl
            const returnUrl = `https://enjoycovered.com/payment-return`;

            // 2. Add the 'body' to your fetch request
            const response = await fetch(`${API_URL}/create-customer-portal-session`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session?.access_token}`
                },
                body: JSON.stringify({ return_url: returnUrl }) // <-- ADD THIS LINE
            });

            const data = await response.json();
            if (data.url) {
                toast.dismiss(toastId);
                if (isMobileApp) {
                    await Browser.open({ url: data.url });
                } else {
                    window.location.href = data.url;
                }
            } else {
              throw new Error(data.error || 'Failed to open billing page.');
            }
        } catch (error: any) {
            console.error("Error creating customer portal session:", error);
            toast.error(error.message, { id: toastId });
        }
    } else {
        toast.error("No active subscription found to manage.");
    }
};
  const handleDeleteAccount = () => {
    setShowDeleteConfirm(true);
  };

const confirmDeleteAccount = async () => {
  setIsDeleting(true);
  try {
    // 1. Call the function
    const { data, error } = await supabase.functions.invoke('delete-user');

    // 2. Supabase invoke returns an error object if the status is not 2xx
    if (error) {
        // Try to parse the error message sent from the Edge Function
        // The error object often contains the response context
        let errorMessage = error.message;
        
        // If the function sent a custom JSON body (like your function does), 
        // checking the context might reveal the specific "error" string you sent.
        if (error instanceof FunctionsHttpError) {
             const body = await error.context.json();
             if (body && body.error) {
                 errorMessage = body.error;
             }
        }
        throw new Error(errorMessage);
    }

    alert('Your account and all associated data have been successfully deleted.');
    await supabase.auth.signOut();
    router.replace('/auth/login');

  } catch (error: any) {
    console.error("Account deletion failed:", error);
    // Now this alert will show the REAL reason (e.g., "Service Role Key missing")
    alert(`Error: ${error.message}`);
  } finally {
    setIsDeleting(false);
    setShowDeleteConfirm(false);
  }
};

if (loading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${
        theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
      }`} >
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }
  return (
    <>
      <div className={`min-h-screen ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900'}`}>
        <NavBar
          theme={theme}
          toggleTheme={() => setTheme(t => (t === 'light' ? 'dark' : 'light'))}
          subscriptionStatus={subscriptionStatus}
          trialEndsAt={trialEndsAt}
        />

        const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';
 
        <div className="flex h-screen">
          {!isLeanMode && (
            <div className="hidden lg:block">
              <Sidebar theme={theme} userName={formData.user_nickname || "User"} />
            </div>
          )}

          <main className="flex-1 overflow-y-auto main-content-padding">
            {isMobileApp ? (
            <div className="p-6">
              <MobileProfileLayout
                formData={formData}
                handleChange={handleChange}
                handleMultiSelectToggle={handleMultiSelectToggle} 
                handleSaveProfile={handleSaveProfile}
                saving={saving}
                userId={userId}
                setFormData={setFormData}
                handleManageSubscription={handleManageSubscription}
                handleDeleteAccount={handleDeleteAccount}
                isDeleting={isDeleting}
              />
            </div>  
            ) : (
              // This is the desktop view
              <div className="p-6 lg:p-10">
                <div className="max-w-4xl mx-auto space-y-8">
                  <div className="mb-8">
                    <h1 className="text-3xl font-bold">Settings</h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your account and preferences.</p>
                  </div>

                  <SettingsCard
                    icon={<User className="text-emerald-600 dark:text-emerald-400" />}
                    title="Profile Information"
                    description="Update your public profile and preferences."
                  >
                    <div className="flex items-center gap-6 mb-6">
                      <AvatarUploader
                        userId={userId}
                        currentAvatarUrl={formData.avatar_url}
                        onUploadSuccess={(newUrl) => setFormData(prev => ({ ...prev, avatar_url: newUrl }))}
                      />
                      <div className="flex-1">
                        <label htmlFor="nickname" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nickname</label>
                        <input
                          id="nickname"
                          type="text"
                          value={formData.user_nickname}
                          onChange={e => handleChange("user_nickname", e.target.value)}
                          className="w-full p-3 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Bio / Description</label>
                        <textarea
                          id="bio"
                          rows={3}
                          value={formData.bio}
                          onChange={e => handleChange("bio", e.target.value)}
                          className="w-full p-3 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white"
                          placeholder="Tell others a little about yourself..."
                        />
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="location" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Location</label>
                        <input
                          id="location"
                          type="text"
                          value={formData.location}
                          onChange={e => handleChange("location", e.target.value)}
                          className="w-full p-3 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="specials" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Specials Importance</label>
                        <select
                          id="specials"
                          value={formData.specials_importance}
                          onChange={e => handleChange("specials_importance", e.target.value)}
                          className="w-full p-3 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white"
                        >
                          <option value="">Select...</option>
                          <option value="Very">Very Important</option>
                          <option value="Somewhat">Somewhat Important</option>
                          <option value="Not Important">Not Important</option>
                        </select>
                      </div>
                    </div>

                    <AnimatePresence>
                    {isEditingDetails && (
                      <DetailedProfileForm
                        formData={formData}
                        setFormData={setFormData}
                        handleMultiSelectToggle={handleMultiSelectToggle} // Pass the function down
                      />
                    )}
                    </AnimatePresence>

                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <ActionButton
                        onClick={() => setIsEditingDetails(prev => !prev)}
                        className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white"
                      >
                        <motion.div animate={{ rotate: isEditingDetails ? 180 : 0 }} className="flex items-center">
                          <ChevronDown size={18} />
                        </motion.div>
                        {isEditingDetails ? 'Hide' : 'Show'} More Settings
                      </ActionButton>
                      <ActionButton
                        onClick={handleSaveProfile}
                        isLoading={saving}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <Save size={18} /> Save Changes
                      </ActionButton>
                    </div>
                  </SettingsCard>

                  <SettingsCard
                    icon={<CreditCard className="text-blue-600 dark:text-blue-400" />}
                    title="Manage Subscription"
                    description="View your plan details and manage your billing."
                  >
                  <ActionButton onClick={handleManageSubscription} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <ExternalLink size={18} />
                    {subscriptionProvider === 'apple' ? 'Manage in App Store' : 'Go to Stripe Portal (if subscribed)'}
                  </ActionButton>
                  </SettingsCard>

                  <SettingsCard
                    icon={<Trash2 className="text-red-600 dark:text-red-400" />}
                    title="Account Deletion"
                    description="Permanently delete your account and all associated data."
                  >
                    {isSocialLogin && (
                      <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg text-sm text-yellow-800 dark:text-yellow-300">
                        <p>You signed in with a social provider (Google/Facebook). To delete your account, you must first remove this app's access from your provider's settings.</p>
                        <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="font-semibold underline mt-2 inline-block">Manage Google Permissions &rarr;</a>
                      </div>
                    )}
                    <ActionButton
                      onClick={handleDeleteAccount}
                      isLoading={isDeleting}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      <AlertTriangle size={18} />
                      {isDeleting ? 'Deleting Account...' : 'Delete My Account'}
                    </ActionButton>
                  </SettingsCard>
                  <div className="h-24" />
                </div>
              </div>
            )} {/* <-- **FIX:** Added the missing closing parenthesis */}
          </main> {/* <-- **FIX:** Moved the closing main tag here */}
        </div>
      </div>

      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDeleteAccount}
        title="Are you absolutely sure?"
        message="This action is irreversible. All your data, including saved lists, preferences, and rewards points, will be permanently deleted."
        confirmText="Yes, delete my account"
        isLoading={isDeleting}
        theme={theme}
      />
    </>
  );
}