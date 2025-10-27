// app/payment-return/page.tsx

"use client";

import React, { useEffect } from "react";
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
// No useRouter import is needed

export default function PaymentReturn() {

  // This useEffect is now only for the native app
  useEffect(() => {
    // This page is now ONLY for mobile.
    // The listener in Header.tsx should close it almost instantly.
    // This timer is just a safety fallback in case that listener fails.
    const fallbackTimer = setTimeout(() => {
      console.log("PaymentReturn: Fallback timer triggered, closing browser.");
      Browser.close().catch(e => console.error("Fallback close failed", e));
    }, 3000); // 3-second safety net

    // Clear the timer if the component unmounts (which it will when Browser.close() succeeds)
    return () => clearTimeout(fallbackTimer);
    
  }, []); // Empty dependency array, runs only once

  // Show a generic message while the Header listener closes this window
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
      <div style={{ fontSize: '24px', fontWeight: 'bold', margin: '20px 0' }}>
        Processing...
      </div>
      <p style={{ fontSize: '16px', color: '#333' }}>
        Please wait, you are being redirected.
      </p>
      <p style={{ fontSize: '14px', color: '#666', marginTop: '40px' }}>
         If this window doesn't close automatically,
        please return to the app. 
        If you're on mobile, close this window.
      </p>
    </div>
  );
}