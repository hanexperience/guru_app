// app/layout.tsx
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import SessionListener from './components/SessionListener'   // <-- client component
import { CartProvider } from "@/contexts/CartContext";

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Covered',
  description: 'Shop wisely,',
  openGraph: { /* … */ },
  twitter:  { /* … */ },
  icons:    { /* … */ },
}


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SessionListener />
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}