// SmartSetupSteps.tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  Chrome,
  Upload,
  CheckCircle,
  Sparkles,
  BadgeCheck,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useRouter } from "next/navigation";

import InvoiceUploader from "../invoices/InvoiceUploader";
import { API_URL } from '@/lib/config';

interface SmartSetupStepsProps {
  userId: string;
  extensionInstalled: boolean;
  invoicesUploaded: boolean;
  onboardingComplete: boolean;
  redirectOnComplete?: boolean;
  onUploadClick?: () => void;
  headerOnly?: boolean;
  isMobileView?: boolean; // <--- 1. ADD THE NEW PROP
}

export default function SmartSetupSteps({
  userId,
  extensionInstalled,
  invoicesUploaded,
  onboardingComplete,
  redirectOnComplete = true,
  onUploadClick,
  headerOnly = false,
  isMobileView = false, // <--- 2. SET A DEFAULT VALUE
}: SmartSetupStepsProps) {
  const router = useRouter();

  // On mobile, the extension step is considered complete automatically.
  const effectiveOnboarding = onboardingComplete;
  const effectiveExtension  = extensionInstalled || isMobileView;
  const effectiveInvoices   = invoicesUploaded || isMobileView;
  
  // Track points
  const [earnedPoints, setEarnedPoints] = useState(0);
  const points        = useMotionValue(0);
  const animated      = useSpring(points, { stiffness: 100, damping: 12 });
  const displayedPts  = useTransform(animated, v => Math.round(v));

  // Step logic
  const [activeStep, setActiveStep] = useState(1);
  useEffect(() => {
    if (!effectiveOnboarding) setActiveStep(1);
    else if (!effectiveExtension) setActiveStep(2);
    else if (!effectiveInvoices)  setActiveStep(3);
    else                          setActiveStep(4);
  }, [effectiveOnboarding, effectiveExtension, effectiveInvoices]);

  // Award points on each milestone
useEffect(() => {
  async function award(reason: string) {
    // --- WRAP THE FETCH CALL IN A TRY...CATCH BLOCK ---
    try {
      const res = await fetch(`${API_URL}/points/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, points: 50, reason })
      });

      if (!res.ok) {
        // Log the server's response if the request wasn't successful
        const errorData = await res.text(); // Use .text() in case the response isn't JSON
        console.error(`[Error] API call failed with status ${res.status}:`, errorData);
        return; // Stop execution if the request failed
      }

      const { points } = await res.json();
      setEarnedPoints(points);

    } catch (error) {
      // This will catch network errors (CORS, server down, etc.)
      console.error("[Error] A network error occurred while trying to fetch:", error);
    }
  }
  if (effectiveOnboarding) award("Completed onboarding");
}, [effectiveOnboarding, userId]);

  useEffect(() => {
    async function awardExt() {
      // Don't award points for the extension on mobile, as it's not user-installed
      if(isMobileView) return;
      
      const res = await fetch(`${API_URL}/points/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, points: 50, reason: "Installed extension" })
      });
      if (res.ok) {
        const { points } = await res.json();
        setEarnedPoints(points);
      }
    }
    if (effectiveExtension) awardExt();
  }, [effectiveExtension, userId, isMobileView]);

  useEffect(() => {
    async function awardInv() {
      const res = await fetch(`${API_URL}/points/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, points: 50, reason: "Synced invoices" })
      });
      if (res.ok) {
        const { points } = await res.json();
        setEarnedPoints(points);
      }
    }
    if (effectiveInvoices) awardInv();
  }, [effectiveInvoices, userId]);

  // Animate points whenever they change
  useEffect(() => {
    points.set(earnedPoints);
  }, [earnedPoints, points]);
  
  // The number of steps is now dynamic based on the view
  const totalStepsForHeaderText = isMobileView ? "one" : "three";


  // If headerOnly, just show the title + points
  if (headerOnly) {
    return (
      <div className="w-full max-w-md mx-auto text-center py-4 px-4 bg-white rounded-xl shadow-sm">
        <h1 className="text-2xl font-bold text-gray-800">
          Get your free month trial in <span className="text-green-600">{totalStepsForHeaderText} easy steps</span>+
        </h1>
        {earnedPoints > 0 && (
          <motion.div
            className="text-lg text-green-700 font-semibold mt-2"
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
          >
            🌟 <motion.span>{displayedPts}</motion.span> Points Earned
          </motion.div>
        )}
      </div>
    );
  }

  // Step cards content helper (we’ll no longer show step 3 here)
  const getStepContent = (stepNum: number) => {
    switch (stepNum) {
      case 1:
        return {
          title: "Complete Onboarding",
          description: "Answer a few quick questions to personalize your experience.",
          icon: <BadgeCheck className="text-green-600" size={28} />,
          action: effectiveOnboarding
            ? { text: "Completed", icon: <CheckCircle size={20} /> }
            : { text: "Start", href: "/grocery-onboarding" }
        };
      case 2: // Kept for desktop view
        return {
          title: "Install Extension",
          description: "Connect your shopping data seamlessly.",
          icon: <Chrome className="text-green-600" size={28} />,
          action: effectiveExtension
            ? { text: "Installed", icon: <CheckCircle size={20} /> }
            : { text: "Install", href: "https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob" }
        };
      default:
        return null;
    }
  };


  return (
    <motion.div
      className="min-h-[70vh] flex flex-col items-center bg-gradient-to-tr from-green-50 to-white py-12 px-6"
    >
      {/* Title */}
      <motion.h1
        className="text-4xl font-bold mb-4 text-gray-800"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Get 1 month free in{" "}
        <span className="text-green-600">{totalStepsForHeaderText} easy steps</span>
      </motion.h1>

      {/* Points Earned (always visible once >0) */}
      {earnedPoints > 0 && (
        <motion.div
          className="text-2xl text-green-700 font-bold mb-8 flex items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          🌟 <motion.span>{displayedPts}</motion.span> Points Earned
        </motion.div>
      )}

      {/* If we’re on Step 3 (sync invoices) and all prerequisites met… */}
      {activeStep === 3 && effectiveOnboarding && effectiveExtension && !effectiveInvoices ? (
        <InvoiceUploader
          extensionInstalled={effectiveExtension}
          completedSteps={{
            profile: effectiveOnboarding,
            goals:   effectiveExtension,
            woolworths: effectiveExtension,
            coles:   effectiveInvoices
          }}
          onSuccess={onUploadClick}
        />
      ) : (
        // --- THIS IS THE CORRECTED CONTAINER ---
        // The conditional logic now sits directly inside this single motion.div
        <motion.div
          className="space-y-6 w-full max-w-xl"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.3 } }
          }}
        >
          {/* The redundant inner <div> has been removed from here */}
          {activeStep === 4 ? (
            // The "All Steps Complete" card is the same for both views
            <motion.div className="bg-green-50 rounded-2xl p-6 text-center shadow">
              <CheckCircle size={48} className="text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-green-800 mb-2">
                All Steps Complete!
              </h3>
              <p className="text-green-700 mb-4">
                You’re all set—let’s head to your Grocery Hub.
              </p>
              <button
                onClick={() => router.push("/smart_groceries")}
                className="px-6 py-2 bg-green-600 text-white rounded-full"
              >
                Go to Grocery Hub
              </button>
            </motion.div>
          ) : isMobileView ? (
            // --- MOBILE VIEW: Only show the onboarding step ---
            (() => {
              const stepContent = getStepContent(1);
              if (!stepContent) return null;
              const { title, description, icon, action } = stepContent;
              return (
                <motion.div
                  className="flex items-center justify-between p-6 rounded-xl bg-white shadow border-l-4 border-green-500"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-full bg-green-100">{icon}</div>
                    <div>
                      <h4 className="text-lg font-semibold">{title}</h4>
                      <p className="text-gray-600">{description}</p>
                    </div>
                  </div>
                  {action.icon ? (
                    <div className="flex items-center gap-1 text-green-600 font-semibold">{action.icon} {action.text}</div>
                  ) : (
                    <a href={action.href} className="flex items-center gap-1 px-4 py-2 bg-green-500 text-white rounded">
                      {action.text} <ChevronRight size={14} />
                    </a>
                  )}
                </motion.div>
              );
            })()
          ) : (
            // --- DESKTOP VIEW ---
            [1, 2].map((stepNum) => {
              const stepContent = getStepContent(stepNum);
              if (!stepContent) return null;

              const { title, description, icon, action } = stepContent;
              const isActive = stepNum === activeStep;
              return (
                <motion.div
                  key={stepNum}
                  className={`flex items-center justify-between p-6 rounded-xl bg-white shadow ${
                    isActive ? "border-l-4 border-green-500" : ""
                  }`}
                  variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-full ${isActive ? "bg-green-100" : "bg-gray-100"}`}>
                      {icon}
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold">{stepNum}. {title}</h4>
                      <p className="text-gray-600">{description}</p>
                    </div>
                  </div>
                  {action.icon ? (
                    <div className="flex items-center gap-1 text-green-600 font-semibold">
                      {action.icon} {action.text}
                    </div>
                  ) : (
                    <a
                      href={action.href}
                      className="flex items-center gap-1 px-4 py-2 bg-green-500 text-white rounded"
                      target={action.href?.startsWith("http") ? "_blank" : undefined}
                    >
                      {action.text} <ChevronRight size={14} />
                    </a>
                  )}
                </motion.div>
              );
            })
          )}
        </motion.div>
      )}
      <div className="mt-8 flex justify-center items-center space-x-2">
        {/* Progress dots */}
        {(isMobileView ? [1] : [1, 2, 3]).map((step) => (
          <div
            key={step}
            className={`h-2 w-8 rounded-full transition-colors ${
              (isMobileView && effectiveOnboarding) || activeStep >= step ? "bg-green-600" : "bg-gray-300"
            }`}
          />
        ))}
      </div>
    </motion.div>
  );
}