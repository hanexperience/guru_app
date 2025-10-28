"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// --- IMPORTS FROM YOUR PROJECT ---
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from "@/lib/supabaseClient";
import AnimatedLogo from '@/components/AnimatedLogo';

// --- HELPER HOOKS ---
const useIsMobileApp = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkDevice = () => setIsMobile(window.innerWidth < 768);
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);
  return isMobile;
};

// --- MAIN COMPONENT ---
function BusinessSignUpPage() {
  const router = useRouter();
  const { userId } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  
  // --- STATE MANAGEMENT FOR UI ---
  const [isVerified, setIsVerified] = useState(false);
  const [showLoginMessage, setShowLoginMessage] = useState(false);
  const [authStatus, setAuthStatus] = useState('loading'); 
  // --- FORM STATE ---
  const [businessName, setBusinessName] = useState('');
  const [postcode, setPostcode] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [discountType, setDiscountType] = useState('existing');
  const [voucherTitle, setVoucherTitle] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [voucherDescription, setVoucherDescription] = useState('');
  const [voucherValue, setVoucherValue] = useState('');
  const [image, setImage] = useState(null);
  const [instagram, setInstagram] = useState('');
  const [x, setX] = useState('');
  const [facebook, setFacebook] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // --- REDIRECTION URL ---
  const signUpUrl = isMobileApp
    ? 'com.covered.app://auth/signup'
    : '/auth/signup';
    
  // --- AUTHENTICATION & REDIRECT LOGIC ---
 useEffect(() => {
    // This effect runs once when the userId from the hook is determined.
    if (userId) {
      setAuthStatus('verified');
      return; // End the effect here if the user is verified.
    }

    // If userId is null, we handle the "unverified" state.
    const verificationTimer = setTimeout(() => {
        // After a brief moment, confirm the user is not logged in.
        setAuthStatus('unverified');

        // Start the redirect timer *after* setting the status.
        const redirectTimer = setTimeout(() => {
            router.push(signUpUrl);
        }, 3000); // 3-second delay for the message to be visible.

        // Cleanup for the redirect timer
        return () => clearTimeout(redirectTimer);
    }, 500); // 0.5-second buffer to ensure the session hook has loaded.

    // Cleanup for the verification timer
    return () => clearTimeout(verificationTimer);
    
  }, [userId, router, signUpUrl]);
  
  // --- FORM HANDLERS (UNCHANGED) ---
  const resetForm = (formElement) => {
    formElement.reset();
    setBusinessName('');
    setPostcode('');
    setBusinessType('');
    setDiscountType('existing');
    setVoucherTitle('');
    setBusinessDescription('');
    setWebsite('');
    setVoucherDescription('');
    setVoucherValue('');
    setImage(null);
    setInstagram('');
    setX('');
    setFacebook('');
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        setError('Please upload a valid image file (PNG, JPG, etc.).');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        setError('Image file size should not exceed 2MB.');
        return;
      }
      setImage(file);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      let imageUrl = '';
      if (image) {
        const fileExt = image.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;
        const { error: uploadError } = await supabase.storage
          .from('business-images')
          .upload(filePath, image);
        if (uploadError) throw new Error(`Image Upload Failed: ${uploadError.message}`);
        const { data } = supabase.storage.from('business-images').getPublicUrl(filePath);
        if (!data || !data.publicUrl) throw new Error("Could not get public URL for the image.");
        imageUrl = data.publicUrl;
      }
      const businessData = {
        business: businessName, postcode, category: businessType, title: voucherTitle,
        description: voucherDescription, business_description: businessDescription,
        website, savings: `$${voucherValue}`, image: imageUrl,
        instagram_handle: instagram, x_handle: x, facebook_page: facebook,
        available: true,
      };
      const { error: insertError } = await supabase.from('rewards').insert([businessData]);
      if (insertError) {
        throw new Error(`Database Insert Failed: ${insertError.message}.`);
      }
      setMessage('Thank you! Your business has been submitted for review.');
      resetForm(e.target);
    } catch (error) {
      setError(`Submission Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // --- RENDER LOGIC ---
  let content;
  if (isVerified) {
    // STATE 1: User is verified, show the form
    content = (
      <>
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Partner with Us</h2>
        <p className="text-gray-600 mb-6">Add your business details to join our rewards program.</p>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Business Details Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-4">Business Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="businessName" className="block text-sm font-medium text-gray-700 mb-1">Name of Business</label>
                <input type="text" id="businessName" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label htmlFor="postcode" className="block text-sm font-medium text-gray-700 mb-1">Postcode</label>
                <input type="text" id="postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="businessType" className="block text-sm font-medium text-gray-700 mb-1">Business Type</label>
                <input type="text" id="businessType" value={businessType} onChange={(e) => setBusinessType(e.target.value)} required placeholder="e.g., Food & Drink, Health" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="businessDescription" className="block text-sm font-medium text-gray-700 mb-1">Description of Business</label>
                <textarea id="businessDescription" value={businessDescription} onChange={(e) => setBusinessDescription(e.target.value)} rows="3" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"></textarea>
              </div>
            </div>
          </div>

          {/* Voucher Details Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-4">Voucher Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="voucherTitle" className="block text-sm font-medium text-gray-700 mb-1">Title for Voucher</label>
                <input type="text" id="voucherTitle" value={voucherTitle} onChange={(e) => setVoucherTitle(e.target.value)} required placeholder="e.g., 2-for-1 Yoga" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="voucherDescription" className="block text-sm font-medium text-gray-700 mb-1">Voucher Description & Rules</label>
                <textarea id="voucherDescription" value={voucherDescription} onChange={(e) => setVoucherDescription(e.target.value)} required rows="3" placeholder="e.g., Not redeemable on Fridays" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"></textarea>
              </div>
              <div>
                <label htmlFor="voucherValue" className="block text-sm font-medium text-gray-700 mb-1">Value of Voucher ($)</label>
                <input type="number" id="voucherValue" value={voucherValue} onChange={(e) => setVoucherValue(e.target.value)} required placeholder="e.g., 20" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label htmlFor="discountType" className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
                <select id="discountType" value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                  <option value="existing">Use Existing Discount</option>
                  <option value="covered_special">Covered Special (max $20 off)</option>
                </select>
              </div>
              <div className="md:col-span-2">
                  <label htmlFor="image" className="block text-sm font-medium text-gray-700 mb-1">Voucher Image</label>
                  <input type="file" id="image" onChange={handleImageChange} accept="image/*" required className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100" />
              </div>
            </div>
          </div>

          {/* Socials Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-4">Contact & Socials</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <input type="url" id="website" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label htmlFor="instagram" className="block text-sm font-medium text-gray-700 mb-1">Instagram</label>
                <input type="text" id="instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourbusiness" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label htmlFor="x" className="block text-sm font-medium text-gray-700 mb-1">X (Twitter)</label>
                <input type="text" id="x" value={x} onChange={(e) => setX(e.target.value)} placeholder="@yourbusiness" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label htmlFor="facebook" className="block text-sm font-medium text-gray-700 mb-1">Facebook</label>
                <input type="url" id="facebook" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/..." className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>
          </div>
          
          {/* Submission */}
          <div>
            <button type="submit" disabled={loading} className="w-full py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition shadow-md font-medium mt-2 disabled:opacity-50">
              {loading ? 'Submitting...' : 'Submit for Review'}
            </button>
          </div>
        </form>

        {message && <p className="mt-4 p-3 rounded-lg text-sm text-center bg-emerald-100 text-emerald-800">{message}</p>}
        {error && <p className="mt-4 p-3 rounded-lg text-sm text-center bg-red-100 text-red-800">{error}</p>}
        <p className="mt-6 text-xs text-center text-gray-500">
          Disclaimer: Not all businesses or vouchers will be available on Covered. Submissions are subject to review.
        </p>
      </>
    );
  } else if (showLoginMessage) {
    // STATE 2: User is unauthenticated, show the message
    content = (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Create an Account to Continue</h2>
        <p className="text-gray-600 mb-6 max-w-sm">
          To add your business, you need to be signed in. Redirecting you...
        </p>
        <a href={signUpUrl} className="w-full max-w-xs py-3 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition shadow-md font-medium">
          Create a Free Account
        </a>
      </div>
    );
  } else {
    // STATE 3: Initial loading state
    content = (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Verifying session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl mx-auto lg:flex rounded-2xl shadow-2xl overflow-hidden bg-white" style={{maxHeight: '95vh'}}>
        <div className="hidden lg:flex flex-col items-center justify-center w-1/2 bg-gradient-to-br from-emerald-500 to-green-600 text-white p-12 text-center">
          <div className="w-40 h-40 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-4xl font-bold">
            Get <span className="text-emerald-200">Covered</span>
          </h1>
          <p className="mt-2 text-emerald-100">
            Eat Well, Spend Less, Enjoy More
          </p>
        </div>
        <div className="w-full lg:w-1/2 bg-white p-6 md:p-8 overflow-y-auto">
          {content}
        </div>
      </div>
    </div>
  );
}

export default BusinessSignUpPage;