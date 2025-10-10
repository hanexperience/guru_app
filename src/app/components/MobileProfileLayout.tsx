// app/components/MobileProfileLayout.tsx

import React from 'react';
import { motion } from 'framer-motion';
import { Save, ExternalLink, Trash2 } from 'lucide-react';
import AvatarUploader from './AvatarUploader';
import CustomLoader from './CustomLoader';

// A reusable component for section titles
const SettingsSection = ({ title }) => (
  <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 px-4 pt-6 pb-2">
    {title.toUpperCase()}
  </h2>
);

// A reusable wrapper for each setting item
const SettingsItem = ({ children, className = "" }) => (
  <div className={`bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 ${className}`}>
    {children}
  </div>
);

export default function MobileProfileLayout({
  formData,
  handleChange,
  handleMultiSelectToggle, // We will add this prop
  handleSaveProfile,
  saving,
  userId,
  setFormData,
  handleManageSubscription,
  handleDeleteAccount,
  isDeleting
}) {
  const dietaryOptions = ["Vegetarian", "Vegan", "Gluten-Free", "Dairy-Free", "Kosher", "Halal", "Nut-Free", "Pescatarian", "Low-Carb", "Keto", "None"];

  return (
    <div className="w-full">
      {/* Profile Header */}
      <div className="flex flex-col items-center p-6 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <AvatarUploader
          userId={userId}
          currentAvatarUrl={formData.avatar_url}
          onUploadSuccess={(newUrl) => setFormData(prev => ({ ...prev, avatar_url: newUrl }))}
        />
        <input
          type="text"
          value={formData.user_nickname}
          onChange={e => handleChange("user_nickname", e.target.value)}
          className="text-2xl font-bold text-center mt-4 w-full bg-transparent border-none focus:ring-0 p-0"
          placeholder="Your Nickname"
        />
        <textarea
          value={formData.bio}
          onChange={e => handleChange("bio", e.target.value)}
          className="text-sm text-center text-gray-500 dark:text-gray-400 mt-1 w-full bg-transparent border-none focus:ring-0 resize-none p-0"
          placeholder="Your Bio"
          rows={2}
        />
      </div>

      {/* --- PROFILE SETTINGS --- */}
      <SettingsSection title="Profile Details" />
      <SettingsItem>
        <label className="text-xs text-gray-500 dark:text-gray-400">Location</label>
        <input
          type="text"
          value={formData.location}
          onChange={e => handleChange("location", e.target.value)}
          className="w-full text-base bg-transparent border-none focus:ring-0 p-0"
          placeholder="e.g., Melbourne, AU"
        />
      </SettingsItem>

      <SettingsItem>
        <label className="text-xs text-gray-500 dark:text-gray-400">Specials Importance</label>
        <select
          value={formData.specials_importance}
          onChange={e => handleChange("specials_importance", e.target.value)}
          className="w-full text-base bg-transparent border-none focus:ring-0 p-0 appearance-none"
        >
          <option value="">Select...</option>
          <option value="Very">Very Important</option>
          <option value="Somewhat">Somewhat Important</option>
          <option value="Not Important">Not Important</option>
        </select>
      </SettingsItem>
      
      {/* --- NEW: Dietary Preferences Section --- */}
      <SettingsSection title="Dietary Preferences" />
      <SettingsItem className="p-0">
        <div className="grid grid-cols-3 gap-px">
          {dietaryOptions.map((diet) => (
            <button
              key={diet}
              onClick={() => handleMultiSelectToggle('dietary_needs', diet)}
              className={`p-3 text-sm font-medium transition-colors text-center ${
                formData.dietary_needs.includes(diet)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {diet}
            </button>
          ))}
        </div>
      </SettingsItem>

      {/* --- NEW: Food Waste Section --- */}
      <SettingsSection title="Food Waste" />
       <SettingsItem>
        <label className="text-xs text-gray-500 dark:text-gray-400">How important is reducing food waste to you?</label>
        <select
          value={formData.food_waste_frequency}
          onChange={e => handleChange("food_waste_frequency", e.target.value)}
          className="w-full text-base bg-transparent border-none focus:ring-0 p-0 appearance-none"
        >
          <option value="">Select Importance...</option>
          <option value="Very">Very</option>
          <option value="Kind of Important">Kind of Important</option>
          <option value="Not Important">Not Important</option>
        </select>
      </SettingsItem>


      {/* --- ACCOUNT SETTINGS --- */}
      <SettingsSection title="Account" />
      <SettingsItem>
        <button
          onClick={handleManageSubscription}
          className="w-full flex justify-between items-center text-blue-600 dark:text-blue-400 font-semibold"
        >
          Manage Subscription
          <ExternalLink size={20} />
        </button>
      </SettingsItem>

      {/* --- DANGER ZONE --- */}
      <SettingsSection title="Danger Zone" />
      <SettingsItem>
        <button
          onClick={handleDeleteAccount}
          disabled={isDeleting}
          className="w-full flex justify-between items-center text-red-600 dark:text-red-400 font-semibold"
        >
          {isDeleting ? 'Deleting...' : 'Delete Account'}
          <Trash2 size={20} />
        </button>
      </SettingsItem>

      {/* **FIX:** Spacer to ensure content scrolls above the sticky footer */}
      <div className="h-36" />

      {/* **FIX:** STICKY FOOTER FOR SAVE BUTTON (raised by 4rem) */}
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 100 }}
        className="fixed bottom-16 left-0 right-0 p-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-t border-gray-200 dark:border-gray-700"
      >
        <button
          onClick={handleSaveProfile}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all duration-200 bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
        >
          {saving ? <CustomLoader size={24} /> : <><Save size={18} /> Save Changes</>}
        </button>
      </motion.div>
    </div>
  );
}