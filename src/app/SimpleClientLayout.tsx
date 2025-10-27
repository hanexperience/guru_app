"use client";

import React from 'react';
import { Toaster } from 'react-hot-toast';

/*
 * This is a super-simple layout.
 * It has NO imports from your project (like PHProvider or AppLayout).
 * It ONLY renders the page (children), the toaster, and the modal root.
*/
export default function SimpleClientLayout({ children }: { children: React.ReactNode }) {
  
  return (
    <>
      {children}<Toaster position="top-right" /><div id="modal-root"></div>
    </>
  );
}