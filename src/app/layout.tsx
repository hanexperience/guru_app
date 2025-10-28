import React from 'react';
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SupabaseProvider from './supabase-provider';
import ClientLayout from './ClientLayout';
import HandleAuthError from './HandleAuthError'; // 👈 1. ADD THIS IMPORT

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
      </head>
      <body className={`... antialiased h-full m-0 p-0`}>
        {/* This component will now check every page load for the error 
          and redirect to /login if it finds it.
        */}
        <HandleAuthError /> {/* 👈 2. ADD THIS COMPONENT HERE */}
        
        <SupabaseProvider>
          <ClientLayout>{children}</ClientLayout>
        </SupabaseProvider>
      </body>
    </html>
  );
}