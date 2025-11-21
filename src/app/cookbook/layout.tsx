// app/cookbook/layout.tsx
"use client";

import React, { useState, Suspense } from "react"; 
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar from "../components/Sidebar"; 
import NavBar from '@/app/components/Header'; 
import { AnimatePresence } from "framer-motion";
import CookbookTabs from "./components/CookbookTabs";
import CookbookManagerModal from "./components/CookbookManagerModal";
import CookbookDataProvider from "./CookbookContext";
import CustomLoader from '@/app/components/CustomLoader';

export default function CookbookLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { theme, toggleTheme, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt } = useUserData();
  const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);
  
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title="Cookbook" />
      
      <div className="flex h-screen w-full pt-16 lg:pt-0">
        <div className="hidden lg:block h-full">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        
        <main className="flex-1 overflow-y-auto bg-transparent w-full">
             {/* 🟢 KEEPING SUSPENSE: This protects the entire layout from 'useSearchParams' errors */}
             <Suspense fallback={<div className="flex h-full items-center justify-center"><CustomLoader size={48} /></div>}>
                 <CookbookDataProvider> 
                    <div className="w-full h-4 lg:h-12"></div> 
                    
                    <div className="px-2 sm:px-4 max-w-7xl mx-auto main-content-padding pb-24">
                      
                        <Suspense fallback={<div className="h-12 w-full bg-gray-100 animate-pulse rounded-lg mb-4" />}>
                            <CookbookTabs onOpenManager={() => setIsCookbookManagerOpen(true)} />
                        </Suspense>
                      
                        {children}
                    </div>

                    <AnimatePresence>
                        {isCookbookManagerOpen && (
                          <CookbookManagerModal
                              isOpen={isCookbookManagerOpen}
                              onClose={() => setIsCookbookManagerOpen(false)}
                              onDataRefresh={() => window.location.reload()} 
                          />
                        )}
                      </AnimatePresence>
                </CookbookDataProvider>
             </Suspense>
        </main>
      </div>
    </div>
  );
}