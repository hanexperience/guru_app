// app/payment-return/page.tsx

"use client";

import React, { useEffect } from "react";
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

// This is a simple interstitial page.
// Its only job is to be the redirect target for Stripe.
// The listener in Header.tsx should catch this page loading and close the browser instantly.

export default function PaymentReturn() {

  // As a fallback, if the listener in Header.tsx fails for any reason,
  // we can add a message for any users who get "stuck" here.
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      // Give the main listener a moment to fire first
      setTimeout(() => {
        // This is a fallback, the primary close is in Header.tsx
        Browser.close().catch(e => console.error("Fallback close failed", e));
      }, 1500); 
    }
  }, []);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      fontFamily: 'sans-serif',
      backgroundColor: '#f9f9f9',
      padding: '20px',
      textAlign: 'center'
    }}>
      {/* You can use your <CustomLoader /> here if you import it */}
      <div style={{ fontSize: '24px', fontWeight: 'bold', margin: '20px 0' }}>
        Processing your payment...
      </div>
      <p style={{ fontSize: '16px', color: '#333' }}>
        This window will close automatically.
      </p>
      <p style={{ fontSize: '14px', color: '#666', marginTop: '40px' }}>
        If this window doesn't close, please manually close it and return to the app.
      </p>
    </div>
  );
}