"use client";

import React, { useState } from 'react';
// ⬇️ Make sure this path points to your actual Supabase client file.
import { supabase } from "@/lib/supabaseClient";

// The 'id' field has been removed from all objects to allow the database to auto-generate it.
const businessesData = [
  { "title": "With Ease Yoga & Dance", "description": "Small Restorative Yoga Studio in Garden Setting – Bonbeach", "points": 0, "savings": null, "expires": null, "image": "/images/businesses/with-ease-yoga-dance.jpeg", "business": "With Ease Yoga & Dance", "category": "Beauty & Wellness", "postcode": "3196" },
];

function AdminSeederPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('Idle');

  const addBusinesses = async () => {
    setLoading(true);
    setStatus('Submitting...');
    try {
      const { error } = await supabase.from('experiences').insert(businessesData);

      if (error) {
        throw error;
      }

      setStatus('Success! All businesses have been added.');
      alert('Success!');
    } catch (error) {
      setStatus(`Error: ${error.message}`);
      alert('An error occurred. Check the console for details.');
      console.error('Error inserting data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>⚙️ Admin Control Panel</h1>
      <p style={styles.text}>
        This page is for a one-time setup to seed the database with business listings.
      </p>
      <button onClick={addBusinesses} disabled={loading} style={styles.button}>
        {loading ? 'Inserting Data...' : 'Click Here to Seed Database'}
      </button>
      <p style={styles.statusText}>
        <strong>Status:</strong> {status}
      </p>
    </div>
  );
}

// Basic styling to make the component visible
const styles = {
  container: {
    fontFamily: 'sans-serif',
    padding: '2rem',
    margin: '2rem',
    border: '3px dashed #cc0000',
    borderRadius: '10px',
    backgroundColor: '#fff0f0',
    textAlign: 'center',
  },
  header: {
    color: '#333',
  },
  text: {
    color: '#555',
    lineHeight: '1.6',
  },
  button: {
    padding: '12px 24px',
    fontSize: '1rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    opacity: 1,
  },
  statusText: {
    marginTop: '20px',
    color: '#333',
    fontWeight: '500',
  }
};

export default AdminSeederPage;