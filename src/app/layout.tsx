// app/layout.tsx

export const dynamic = 'force-static';

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import RootClient from "./RootClient";
import { Toaster } from 'react-hot-toast';


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Covered",
  description: "Shop wisely",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* ✅ Add background classes to the body */}
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gradient-to-br from-green-50 to-blue-50`}>
        <RootClient>{children}</RootClient>
        <Toaster position="top-right" />
      </body>
    </html>
  );
}