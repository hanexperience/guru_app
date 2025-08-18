// src/components/AdminDataSeeder.js (or wherever you like)

import { supabase } from '../supabaseClient'; // Adjust the import path to your Supabase client

// The data you want to insert
const businessesData = [
  { "id": 1, "title": "The Cove Hotel", "description": "Pub & Bistro with Marina View – Patterson Lakes", "points": null, "savings": null, "expires": null, "image": "/images/businesses/the-cove-hotel.jpeg", "business": "The Cove Hotel", "category": "Food & Drink", "postcode": "3197" },
  { "id": 2, "title": "Beer & Wine Co.", "description": "Bar & Wine Venue – Patterson Lakes", "points": null, "savings": null, "expires": null, "image": "/images/businesses/beer-wine-co.jpeg", "business": "Beer & Wine Co.", "category": "Food & Drink", "postcode": "3197" },
  // ... Paste the rest of your business data here
  { "id": 27, "title": "Mordialloc Yoga Studio", "description": "Traditional Yoga...", "points": null, "savings": null, "expires": null, "image": "/images/businesses/mordialloc-yoga-studio.jpeg", "business": "Mordialloc Yoga Studio", "category": "Beauty & Wellness", "postcode": "3195" }
];

function AdminDataSeeder() {
  const addBusinesses = async () => {
    console.log("Attempting to insert data...");

    // Replace 'businesses' with the actual name of your table
    const { data, error } = await supabase
      .from('businesses')
      .insert(businessesData);

    if (error) {
      console.error('Error inserting data:', error);
      alert('Error inserting data. Check the console.');
    } else {
      console.log('Successfully added businesses!', data);
      alert('Success! Data has been added.');
    }
  };

  return (
    <div style={{ padding: '20px', border: '2px solid red', margin: '20px' }}>
      <h2>Admin Only: Data Seeder</h2>
      <button onClick={addBusinesses}>
        Insert Business Data
      </button>
    </div>
  );
}

export default AdminDataSeeder;