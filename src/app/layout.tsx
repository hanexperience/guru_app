import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css"; // Ensure the import path is correct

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
  description: "Shop wisely, ",
  openGraph: {
    type: "website",
    url: "https://enjoycovered.com",
    title: "Covered",
    description: "Spend Wisely Stop Waste",
    images: [
      {
        url: "https://yourdomain.com/og-image.jpg",
        width: 800,
        height: 600,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Covered",
    description: "Spend Wisely Stop Waste",
    images: ["https://yourdomain.com/twitter-image.jpg"],
  },
  icons: {
    icon: "/icon16.png",
    apple: "/icon16.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
