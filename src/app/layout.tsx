import React from 'react';
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SupabaseProvider from './supabase-provider';
import ClientLayout from './ClientLayout';
import HandleAuthError from './HandleAuthError';
import { Suspense } from 'react';

// --- 1. Import PostHog Provider ---
import { PHProvider } from '@/components/PHProvider'; // Adjust path if needed

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning={true} className="h-full">
      <head>
        <meta 
          name="viewport" 
          content="width=device-width, initial-scale=1, viewport-fit=cover" 
        />
        {/* Google Tag (gtag.js) for Analytics */}
        <script 
          async 
          src="https://www.googletagmanager.com/gtag/js?id=G-R3H6Q5F6Z7"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-R3H6Q5F6Z7');
            `,
          }}
        />
      </head>
      <body className={`... antialiased h-full m-0 p-0`}>
        
        {/* --- 2. Wrap all body content with PHProvider --- */}
        <PHProvider>
          <Suspense fallback={null}>
            <HandleAuthError />
          </Suspense>
          
          <SupabaseProvider>
            <ClientLayout>{children}</ClientLayout>
          </SupabaseProvider>
        </PHProvider>

      </body>
    </html>
  );
}