// app/payment-return/page.tsx

"use client";

import React, { useEffect } from "react";
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { useRouter } from 'next/navigation';


export default function PaymentReturn() {
  const router = useRouter(); // <-- 2. INITIALIZE THE ROUTER

  useEffect(() => {
    // Check if we are on a native app (iOS/Android)
    if (Capacitor.isNativePlatform()) {
      // --- NATIVE MOBILE FLOW ---
      // This is correct. The listener in Header.tsx will close
      // this window. This timer is just a fallback.
      const fallbackTimer = setTimeout(() => {
        console.log("PaymentReturn: Fallback timer triggered, closing browser.");
        Browser.close().catch(e => console.error("Fallback close failed", e));
      }, 2500); // Give the main listener 2.5 seconds

      return () => clearTimeout(fallbackTimer);
      
    } else {
      // --- DESKTOP WEB FLOW ---
      // We are in a regular web browser, not the app.
      // Redirect the user back to the dashboard.
      console.log("PaymentReturn: Desktop platform detected, redirecting to /dashboard.");
      
      // We use router.replace() so this page isn't in the browser history.
      // You can also check for ?session_id if you want to show a success toast on the dashboard.
      router.replace('/dashboard');
    }
  }, [router]); // <-- 3. ADD ROUTER TO DEPENDENCY ARRAY

  // Show a generic message while the redirect/close is happening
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
      </img_assist_gen>
      <p style={{ fontSize: '14px', color: '#666', marginTop: '40px' }}>
        If this window doesn't close or redirect automatically,
        please return to the app.
      </p>
    </div>
  );
}