"use client";
import React, { useState } from 'react';
// We'll import createClient directly to resolve the path issue
import { createClient } from '@supabase/supabase-js';

// --- SUPABASE CLIENT SETUP ---
// IMPORTANT: Replace with your actual Supabase URL and Anon Key
// It's best to use environment variables for this in a real project
const supabaseUrl = 'https://buzwriwmcanlaqjtdqzi.supabase.co'; // e.g., 'https://xyz.supabase.co'
const supabaseAnonKey = 'SUPABASE_ANON_KEY'
// Initialize the Supabase client
const supabase = createClient(supabaseUrl, supabaseAnonKey);


// A simple SVG logo component to replicate the one in your screenshot
const CoveredLogo = () => (
  <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" stroke="white" strokeWidth="4"/>
    <circle cx="65" cy="35" r="8" fill="white"/>
  </svg>
);


function BusinessSignUpPage() {
  // --- STATE MANAGEMENT ---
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

  // --- FORM RESET FUNCTION ---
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
  }

  // --- HANDLERS ---
  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Basic validation for image type and size (e.g., max 2MB)
      if (!file.type.startsWith('image/')) {
        setError('Please upload a valid image file (PNG, JPG, etc.).');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        setError('Image file size should not exceed 2MB.');
        return;
      }
      setImage(file);
      setError(''); // Clear previous errors
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    // Simple validation to check if Supabase client is configured
    if (supabaseUrl === 'YOUR_SUPABASE_URL' || supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY') {
        setError("Supabase is not configured. Please add your URL and Anon Key.");
        setLoading(false);
        return;
    }

    try {
      // 1. Handle image upload first
      let imageUrl = '';
      if (image) {
        const fileExt = image.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('business-images') // Your bucket name
          .upload(filePath, image);

        if (uploadError) {
          throw new Error(`Image Upload Failed: ${uploadError.message}`);
        }

        // Get the public URL of the uploaded image
        const { data } = supabase.storage
          .from('business-images')
          .getPublicUrl(filePath);
        
        if (!data || !data.publicUrl) {
            throw new Error("Could not get public URL for the image.");
        }
        imageUrl = data.publicUrl;
      }

      // 2. Prepare data for the table
      const businessData = {
        business: businessName,
        postcode: postcode,
        category: businessType,
        title: voucherTitle,
        description: voucherDescription,
        business_description: businessDescription,
        website: website,
        savings: `$${voucherValue}`,
        image: imageUrl,
        instagram_handle: instagram,
        x_handle: x,
        facebook_page: facebook,
        available: true, // Default to true, you can change this later
      };

      // 3. Insert the data into the table
      const { error: insertError } = await supabase
        .from('experiences') // IMPORTANT: Replace with your actual table name
        .insert([businessData]);

      if (insertError) {
        // **IMPROVED ERROR HANDLING**
        // Log the full error object to the console for detailed debugging
        console.error('Supabase insert error:', insertError);
        // Throw a more informative error to the user
        throw new Error(`Database Insert Failed: ${insertError.message}. Check the console for more details.`);
      }

      setMessage('Thank you! Your business has been submitted for review.');
      // Reset form fields after successful submission
      resetForm(e.target);

    } catch (error) {
      setError(`Submission Error: ${error.message}`);
      console.error('Detailed Submission Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // --- RENDER ---
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl mx-auto lg:flex rounded-xl shadow-2xl overflow-hidden">
        
        {/* Left Panel - Branding */}
        <div className="w-full lg:w-1/3 bg-[#16a34a] text-white flex flex-col items-center justify-center p-12 text-center">
          <CoveredLogo />
          <h1 className="text-4xl font-bold mt-6">Get Covered</h1>
          <p className="mt-2 text-lg opacity-90">Save money to enrich your life.</p>
        </div>

        {/* Right Panel - Form */}
        <div className="w-full lg:w-2/3 bg-white p-8 md:p-12">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Partner with Us</h2>
          <p className="text-gray-600 mb-8">Add your business details to join our rewards program.</p>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Business Details Section */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-4">Business Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="businessName" className="block text-sm font-medium text-gray-700">Name of Business</label>
                  <input type="text" id="businessName" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div>
                  <label htmlFor="postcode" className="block text-sm font-medium text-gray-700">Postcode</label>
                  <input type="text" id="postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="businessType" className="block text-sm font-medium text-gray-700">Business Type (e.g., Food & Drink, Health, Retail)</label>
                  <input type="text" id="businessType" value={businessType} onChange={(e) => setBusinessType(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="businessDescription" className="block text-sm font-medium text-gray-700">Description of Business</label>
                  <textarea id="businessDescription" value={businessDescription} onChange={(e) => setBusinessDescription(e.target.value)} rows="3" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"></textarea>
                </div>
              </div>
            </div>

            {/* Voucher Details Section */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-4">Voucher Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label htmlFor="voucherTitle" className="block text-sm font-medium text-gray-700">Title for Voucher</label>
                  <input type="text" id="voucherTitle" value={voucherTitle} onChange={(e) => setVoucherTitle(e.target.value)} required placeholder="e.g., Brunch Specials, 2-for-1 Yoga" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="voucherDescription" className="block text-sm font-medium text-gray-700">Description of Voucher & Redemption Rules</label>
                  <textarea id="voucherDescription" value={voucherDescription} onChange={(e) => setVoucherDescription(e.target.value)} required rows="3" placeholder="e.g., Not redeemable on Fridays" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"></textarea>
                </div>
                <div>
                  <label htmlFor="voucherValue" className="block text-sm font-medium text-gray-700">Total Value of Voucher ($)</label>
                  <input type="number" id="voucherValue" value={voucherValue} onChange={(e) => setVoucherValue(e.target.value)} required placeholder="e.g., 20" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div>
                  <label htmlFor="discountType" className="block text-sm font-medium text-gray-700">Discount Type</label>
                  <select id="discountType" value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500">
                    <option value="existing">Use Existing Discount</option>
                    <option value="covered_special">Covered Special (max $20 off)</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="image" className="block text-sm font-medium text-gray-700">Voucher Image</label>
                    <input type="file" id="image" onChange={handleImageChange} accept="image/*" required className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100" />
                </div>
              </div>
            </div>

            {/* Socials Section */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-4">Contact & Socials</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="website" className="block text-sm font-medium text-gray-700">Website</label>
                  <input type="url" id="website" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div>
                  <label htmlFor="instagram" className="block text-sm font-medium text-gray-700">Instagram Handle</label>
                  <input type="text" id="instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourbusiness" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div>
                  <label htmlFor="x" className="block text-sm font-medium text-gray-700">X (Twitter) Handle</label>
                  <input type="text" id="x" value={x} onChange={(e) => setX(e.target.value)} placeholder="@yourbusiness" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
                <div>
                  <label htmlFor="facebook" className="block text-sm font-medium text-gray-700">Facebook Page URL</label>
                  <input type="url" id="facebook" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/yourbusiness" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500" />
                </div>
              </div>
            </div>
            
            {/* Submission */}
            <div>
              <button type="submit" disabled={loading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-lg font-bold text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors">
                {loading ? 'Submitting...' : 'Submit for Review'}
              </button>
            </div>
          </form>

          {/* Messages */}
          {message && <p className="mt-4 text-center text-green-600 bg-green-50 p-3 rounded-md">{message}</p>}
          {error && <p className="mt-4 text-center text-red-600 bg-red-50 p-3 rounded-md">{error}</p>}

          <p className="mt-8 text-xs text-center text-gray-500">
            Disclaimer: Not all businesses or vouchers will be available on Covered. Submissions are subject to review.
          </p>
        </div>
      </div>
    </div>
  );
}

export default BusinessSignUpPage;