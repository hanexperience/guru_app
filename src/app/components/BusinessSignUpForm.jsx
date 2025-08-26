import React, { useState } from 'react';
import { supabase } from '../supabaseClient'; // Import the client
import './BusinessSignUpForm.css'; // We'll create this file for styling

function BusinessSignUpForm() {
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

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImage(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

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
          throw uploadError;
        }

        // Get the public URL of the uploaded image
        const { data } = supabase.storage
          .from('business-images')
          .getPublicUrl(filePath);
        
        imageUrl = data.publicUrl;
      }

      // 2. Prepare data for the table
      const businessData = {
        business: businessName,
        postcode: postcode,
        category: businessType,
        title: voucherTitle,
        description: voucherDescription, // This is the voucher description
        business_description: businessDescription, // The new column for business description
        website: website,
        savings: `$${voucherValue}`, // Prepending the '$' symbol
        image: imageUrl,
        instagram_handle: instagram,
        x_handle: x,
        facebook_page: facebook,
        // Default values for columns not in the form
        available: true,
      };

      // 3. Insert the data into the table
      const { error } = await supabase
        .from('your_table_name') // Replace with your table name
        .insert([businessData]);

      if (error) {
        throw error;
      }

      setMessage('Thank you! Your business has been submitted.');
      // Optionally reset the form here
      // e.target.reset(); 

    } catch (error) {
      setMessage(`Error: ${error.message}`);
      console.error('Submission Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2>Join the Covered Rewards Program</h2>
      <p>Fill out the form below to feature your business and offers on our platform.</p>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Name of Business</label>
          <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
        </div>
        
        <div className="form-group">
          <label>Postcode</label>
          <input type="text" value={postcode} onChange={(e) => setPostcode(e.target.value)} required />
        </div>

        <div className="form-group">
          <label>Business Type (e.g., Food & Drink, Health, Retail)</label>
          <input type="text" value={businessType} onChange={(e) => setBusinessType(e.target.value)} required />
        </div>
        
        <div className="form-group">
          <label>Description of Business</label>
          <textarea value={businessDescription} onChange={(e) => setBusinessDescription(e.target.value)} rows="3"></textarea>
        </div>

        <hr className="divider" />
        <h4>Voucher Details</h4>

        <div className="form-group">
          <label>Title for Voucher (e.g., Brunch Specials, 2-for-1 Yoga)</label>
          <input type="text" value={voucherTitle} onChange={(e) => setVoucherTitle(e.target.value)} required />
        </div>

        <div className="form-group">
          <label>Description of Voucher (include redemption parameters, e.g., "Not redeemable on Fridays")</label>
          <textarea value={voucherDescription} onChange={(e) => setVoucherDescription(e.target.value)} required rows="3"></textarea>
        </div>
        
        <div className="form-group">
          <label>Total Value of the Voucher ($)</label>
          <input type="number" value={voucherValue} onChange={(e) => setVoucherValue(e.target.value)} required placeholder="e.g., 20" />
        </div>

        <div className="form-group">
          <label>Discount Type</label>
          <select value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
            <option value="existing">Use Existing Discount</option>
            <option value="covered_special">Covered Special (max $20 off)</option>
          </select>
        </div>

        <div className="form-group">
          <label>Upload an Image for the Voucher</label>
          <input type="file" onChange={handleImageChange} accept="image/*" required />
        </div>

        <hr className="divider" />
        <h4>Contact & Socials</h4>

        <div className="form-group">
          <label>Website</label>
          <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
        </div>
        
        <div className="form-group">
          <label>Instagram Handle</label>
          <input type="text" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourbusiness" />
        </div>
        
        <div className="form-group">
          <label>X (Twitter) Handle</label>
          <input type="text" value={x} onChange={(e) => setX(e.target.value)} placeholder="@yourbusiness" />
        </div>

        <div className="form-group">
          <label>Facebook Page URL</label>
          <input type="url" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/yourbusiness" />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit for Review'}
        </button>
      </form>

      {message && <p className="form-message">{message}</p>}

      <p className="disclaimer">
        Disclaimer: Not all businesses or vouchers will be available on Covered. Submissions are subject to review.
      </p>
    </div>
  );
}

export default BusinessSignUpForm;