import React, { useState } from 'react';
// We'll import createClient from a CDN to resolve the path issue
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';

// --- SUPABASE CLIENT SETUP ---
// IMPORTANT: Replace with your actual Supabase URL and Anon Key
// It's best to use environment variables for this in a real project
const supabaseUrl = 'SUPABASE_URL'; // e.g., 'https://xyz.supabase.co'
const supabaseAnonKey = 'SUPABASE_ANON_KEY'; // e.g., 'ey...'

// Initialize the Supabase client
const supabase = createClient(supabaseUrl, supabaseAnonKey);


// Placeholder for your AnimatedLogo component.
// In your actual project, you would import this from '@/components/AnimatedLogo'
const AnimatedLogo = () => (
    <div className="w-full h-full rounded-full bg-white/20 flex items-center justify-center animate-pulse">
        <div className="w-2/3 h-2/3 rounded-full bg-white/30 flex items-center justify-center">
             <div className="w-1/2 h-1/2 rounded-full bg-white/40"></div>
        </div>
    </div>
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

    if (supabaseUrl === 'YOUR_SUPABASE_URL' || supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY') {
        setError("Supabase is not configured. Please add your URL and Anon Key.");
        setLoading(false);
        return;
    }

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
        console.error('Supabase insert error:', insertError);
        throw new Error(`Database Insert Failed: ${insertError.message}.`);
      }

      setMessage('Thank you! Your business has been submitted for review.');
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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl mx-auto lg:flex rounded-2xl shadow-2xl overflow-hidden bg-white" style={{maxHeight: '95vh'}}>
        
        {/* Left Panel - Branding */}
        <div className="hidden lg:flex flex-col items-center justify-center w-1/2 bg-gradient-to-br from-emerald-500 to-green-600 text-white p-12 text-center">
          <div className="w-40 h-40 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-4xl font-bold">
            Get <span className="text-emerald-200">Covered</span>
          </h1>
          <p className="mt-2 text-emerald-100">
            Save money to enrich your life.
          </p>
        </div>

        {/* Right Panel - Form */}
        <div className="w-full lg:w-1/2 bg-white p-6 md:p-8 overflow-y-auto">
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

          {/* Messages */}
          {message && <p className="mt-4 p-3 rounded-lg text-sm text-center bg-emerald-100 text-emerald-800">{message}</p>}
          {error && <p className="mt-4 p-3 rounded-lg text-sm text-center bg-red-100 text-red-800">{error}</p>}

          <p className="mt-6 text-xs text-center text-gray-500">
            Disclaimer: Not all businesses or vouchers will be available on Covered. Submissions are subject to review.
          </p>
        </div>
      </div>
    </div>
  );
}

export default BusinessSignUpPage;
