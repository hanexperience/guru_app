"use client";

import React, { useEffect, useState } from "react";
import { Chrome, Upload, CheckCircle, Sparkles, BadgeCheck } from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useRouter } from "next/navigation";
import { tree } from "next/dist/build/templates/app-page";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';


interface SmartSetupStepsProps {
  userId: string;
  extensionInstalled: boolean;
  invoicesUploaded: boolean;
  onboardingComplete: boolean;
  redirectOnComplete?: boolean;
  onUploadClick?: () => void; 
  headerOnly?: boolean;
}

export default function SmartSetupSteps({
  userId,
  extensionInstalled,
  invoicesUploaded,
  onboardingComplete,
  redirectOnComplete = true,
  onUploadClick,
  headerOnly = false, 
}: SmartSetupStepsProps) {
  const router = useRouter();

  // ✅ Debug toggles for local testing
  const debugOnboardingComplete = false;
  const debugExtensionInstalled = false;
  const debugInvoicesUploaded = false;

  // ✅ Apply debug overrides
  const effectiveOnboarding = debugOnboardingComplete ? false : onboardingComplete;
  const effectiveExtension = debugExtensionInstalled ? true : extensionInstalled;
  const effectiveInvoices = debugInvoicesUploaded ? false : invoicesUploaded;

  const [earnedPoints, setEarnedPoints] = useState(0);
  const [showCongrats, setShowCongrats] = useState(false);
  const [backgroundPulse, setBackgroundPulse] = useState(false);
  const [showFinalSuccess, setShowFinalSuccess] = useState(false);
  const [redirected, setRedirected] = useState(false);

  const points = useMotionValue(0);
  const animatedPoints = useSpring(points, { stiffness: 100, damping: 12 });
  const animatedPointsDisplay = useTransform(animatedPoints, (latest) => Math.round(latest));
  const [showUploader, setShowUploader] = useState(false);
  

  useEffect(() => {
    points.set(earnedPoints);
  }, [earnedPoints, points]);

  useEffect(() => {
    if (!effectiveOnboarding || !userId) return;    // ← added `!userId` guard
  
    const award = async () => {
          try {
              const res = await fetch(`${API_URL}/points/add`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  user_id: userId,
                  points: 50,
                  reason: "Completed onboarding"
                })
              });
              const json = await res.json();
              if (res.ok) {
                setEarnedPoints(json.points);
              } else {
                console.error("Award points failed:", json.error);
              }
            } catch (err) {
            console.error("Network error awarding points:", err);
            }
    };
  
    award();
    triggerCongrats();
  }, [effectiveOnboarding, userId]);  // ← add `userId` to deps
  


  useEffect(() => {
    if (!effectiveExtension) return;
  
    const award = async () => {
      try {
        const res = await fetch(`${API_URL}/points/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            points: 50,
            reason: "Installed Extension"
          })
        });
        const json = await res.json();
        if (res.ok) {
          setEarnedPoints(json.points);
        } else {
          console.error("Award points failed:", json.error);
        }
      } catch (err) {
        console.error("Network error awarding points:", err);
      }
    };
  
    award();
    triggerCongrats();
  }, [effectiveExtension]);



  useEffect(() => {
    if (!effectiveInvoices) return;
  
    const award = async () => {
      try {
        const res = await fetch(`${API_URL}/points/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            points: 50,
            reason: "Synced Invoices"
          })
        });
        const json = await res.json();
        if (res.ok) {
          setEarnedPoints(json.points);
        } else {
          console.error("Award points failed:", json.error);
        }
      } catch (err) {
        console.error("Network error awarding points:", err);
      }
    };
  
    award();
    triggerCongrats();
  }, [effectiveInvoices]);


  useEffect(() => {
    const allComplete = effectiveOnboarding && effectiveExtension && effectiveInvoices;
    if (allComplete && earnedPoints >= 150 && !redirected) {
      setShowFinalSuccess(true);
      playSuccessSound();

      setTimeout(() => {
        if (redirectOnComplete) {
          router.push("/dashboard");
        }
        setShowFinalSuccess(false);
        setRedirected(true);
      }, 3500);
    }
  }, [earnedPoints, effectiveOnboarding, effectiveExtension, effectiveInvoices, redirected, redirectOnComplete, router]);

  const triggerCongrats = () => {
    setShowCongrats(true);
    setBackgroundPulse(true);
    playSuccessSound();
    setTimeout(() => setShowCongrats(false), 3000);
    setTimeout(() => setBackgroundPulse(false), 6000);
  };

  const playSuccessSound = () => {
    const audio = new Audio("/sounds/level-up.mp3");
    audio.volume = 0.5;
    audio.play();
  };


    if (headerOnly) {
      return (
        <div className="w-full max-w-md mx-auto text-center py-4 px-4 bg-white rounded-xl shadow-sm">
          <h1 className="text-2xl font-bold text-gray-800">
            Start your journey in <span className="text-green-600">three easy steps</span>+        
          </h1>
          {earnedPoints > 0 && (
            <motion.div className="text-lg text-green-700 font-semibold mt-2">
              🌟 <motion.span>{animatedPointsDisplay}</motion.span> Points Earned
            </motion.div>
          )}
        </div>
      );
    }

  return (
    <motion.div
    className="min-h-[70vh] flex flex-col justify-center items-center bg-gradient-to-tr from-green-50 to-white py-12 px-6 relative"
    animate={backgroundPulse ? { backgroundColor: "#bbf7d0" } : { backgroundColor: "#f0fdf4" }}
      transition={{ duration: 1.5 }}
    >
      <AnimatePresence>
        {showCongrats && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-10 bg-green-200 text-green-900 font-semibold px-6 py-3 rounded-full shadow"
          >
            <Sparkles className="inline-block mr-2" /> Points earned!
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFinalSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-24 bg-green-100 text-green-800 font-bold px-8 py-4 rounded-xl shadow"
          >
            ✅ All steps complete! Redirecting to your dashboard...
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-3xl w-full text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-6 text-gray-800 leading-tight">
          Start your journey in <span className="text-green-600">three easy steps</span>
        </h1>

        {earnedPoints > 0 && (
          <motion.div className="text-2xl text-green-700 font-bold mb-8">
            🌟 <motion.span>{animatedPointsDisplay}</motion.span> Points Earned
          </motion.div>
        )}

{!headerOnly && (
  <>

        {/* Step 1: Onboarding */}
        <motion.div className="bg-white rounded-xl shadow p-6 mb-6 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-full">
              <BadgeCheck className="text-green-600" size={28} />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-semibold text-gray-800 mb-1">
                1. Complete Onboarding
              </h3>
              <p className="text-gray-600 text-sm">
                Answer a few quick questions to personalize your experience.
              </p>
            </div>
          </div>
          {effectiveOnboarding ? (
            <div className="flex items-center gap-2 text-green-600 font-semibold">
              <CheckCircle size={20} /> Completed
            </div>
          ) : (
            <a href="/grocery-onboarding" className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold shadow transition">
              Start
            </a>
          )}
        </motion.div>

        {/* Step 2: Install Extension */}
        <motion.div className="bg-white rounded-xl shadow p-6 mb-6 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-full">
              <Chrome className="text-green-600" size={28} />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-semibold text-gray-800 mb-1">
                2. Install Extension
              </h3>
              <p className="text-gray-600 text-sm">Connect your shopping data seamlessly.</p>
            </div>
          </div>
          {effectiveExtension ? (
            <div className="flex items-center gap-2 text-green-600 font-semibold">
              <CheckCircle size={20} /> Installed
            </div>
          ) : (
            <a
              href="https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold shadow transition"
            >
              Install
            </a>
          )}
        </motion.div>

        {/* Step 3: Upload Invoices */}
        <motion.div className="bg-white rounded-xl shadow p-6 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-full">
              <Upload className="text-green-600" size={28} />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-semibold text-gray-800 mb-1">
                3. Sync Past Invoices
              </h3>
              <p className="text-gray-600 text-sm">Boost your predictions by syncing invoices.</p>
            </div>
          </div>
          {effectiveInvoices ? (
        <div className="flex items-center gap-2 text-green-600 font-semibold">
          <CheckCircle size={20} /> Synced
        </div>
      ) : effectiveExtension ? (
        <button
          onClick={onUploadClick || (() => router.push("/upload"))}
          className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold shadow transition"
        >
          Sync
        </button>
      ) : (
        <div className="relative flex flex-col items-center group">
          <button
            disabled
            className="px-5 py-2 bg-gray-300 text-gray-500 rounded-full font-semibold shadow transition cursor-not-allowed"
          >
            Upload
          </button>

          {/* Tooltip (only shows on hover) */}
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 0 }}
            whileHover={{ opacity: 1, y: -5 }}
            transition={{ duration: 0.3 }}
            className="absolute bottom-full mb-2 w-56 bg-black text-white text-xs rounded-md px-3 py-2 shadow-lg z-10 text-center"
          >
            Install the Extension first to enable uploading invoices.
          </motion.div>
          
        </div>
      )}


        </motion.div>
        </>
        )}
      </div>
    </motion.div>
  );
}
