import React from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Viewport } from 'next';
import SupabaseProvider from './supabase-provider';
import ClientLayout from "./ClientLayout"; // Import the new client component
import Script from 'next/script';
import "./globals.css";

// This is a Server Component, so you can export metadata
export const viewport: Viewport = {
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SupabaseProvider>
          <ClientLayout>{children}</ClientLayout>
        </SupabaseProvider>
        <Script
          id="hs-script-loader"
          strategy="afterInteractive"
          src="//js-ap1.hs-scripts.com/442339183.js"
        />
      </body>
    </html>
  );
}