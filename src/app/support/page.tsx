// app/support/page.tsx

import React from 'react';
import Link from 'next/link';
import AnimatedLogo from '@/components/AnimatedLogo'; // Adjust path if needed
import GradientText from '../components/GradientText'; // Adjust path if needed

export default function SupportPage() {
  // IMPORTANT: Replace with your actual support email
  const SUPPORT_EMAIL = "support@enjoycovered.com";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-8">
        
        {/* Header */}
        <div className="flex flex-col items-center justify-center text-center pb-6 border-b border-gray-200">
          <div className="w-24 h-24 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
            Get
            <span className="text-[#10b981]"> <GradientText> Covered</GradientText></span>
          </h1>
          <h2 className="text-2xl font-semibold text-gray-700 mt-2">
            Support Center
          </h2>
        </div>

        {/* Content */}
        <div className="mt-6">
          <p className="text-gray-600 text-lg text-center mb-6">
            We're here to help! If you have any questions, issues, or feedback, please don't hesitate to reach out.
          </p>

          <h3 className="text-xl font-bold text-gray-800 mb-3">Contact Us</h3>
          <p className="text-gray-600 text-base mb-4">
            The best way to get in touch is to send an email directly to our support team. We'll get back to you as soon as possible.
          </p>
          
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="w-full block text-center py-3 bg-[#24de75] text-white rounded-lg hover:bg-[#169e52] transition shadow-md font-medium text-lg"
          >
            Email Support: {SUPPORT_EMAIL}
          </a>

          <h3 className="text-xl font-bold text-gray-800 mt-8 mb-3">Common Questions</h3>
          <ul className="space-y-2 list-disc list-inside text-gray-600">
            <li>How does the 2-week free trial work?</li>
            <li>How do I manage my subscription?</li>
          </ul>
           <p className="text-gray-600 text-base mt-4">
            For answers to these and other questions, you can also visit our{' '}
            <Link href="/faq" className="text-[#10b981] font-medium hover:text-[#0e9c6f]">
              FAQ page
            </Link> 
            {' '} (coming soon).
          </p>
        </div>

        {/* Footer Link */}
        <div className="mt-8 text-center text-sm border-t border-gray-200 pt-6">
          <Link href="/" className="text-[#10b981] font-medium hover:text-[#0e9c6f]">
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}