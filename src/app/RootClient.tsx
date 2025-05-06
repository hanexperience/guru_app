// app/RootClient.tsx
"use client";

import React from "react";
import SessionListener from "./components/SessionListener";
import { CartProvider } from "@/contexts/CartContext";
import AppShell from "./AppShell";

export default function RootClient({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Client‐only bits: session listener and cart context */}
      <SessionListener />
      <CartProvider>
        <AppShell>{children}</AppShell>
      </CartProvider>
    </>
  );
}
