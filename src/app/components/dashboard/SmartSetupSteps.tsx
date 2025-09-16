"use client";

import React, { useEffect, useState } from "react";
import {
  Chrome,
  CheckCircle,
  BadgeCheck,
  ChevronRight,
  Sparkles,
  Zap,
  X 
} from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import InvoiceUploader from "../invoices/InvoiceUploader";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { awardPoints } from "@/lib/points";


interface SmartSetupStepsProps {
  userId: string;
  extensionInstalled: boolean;
  invoicesUploaded: boolean;
  onboardingComplete: boolean;
  onUploadClick?: () => void;
  isMobileView?: boolean;
  onSkip?: () => void;
  onExtensionDetected?: () => void;
}

export default function SmartSetupSteps({
  userId,
  extensionInstalled,
  invoicesUploaded,
  onboardingComplete,
  onUploadClick,
  isMobileView = false,
  onSkip,
  onExtensionDetected,
}: SmartSetupStepsProps) {
  const router = useRouter();
  const [extensionSkipped, setExtensionSkipped] = useState(false);

  const effectiveOnboarding = onboardingComplete;
  // This logic correctly marks the extension step as complete for mobile
  const effectiveExtension = extensionInstalled || isMobileView || extensionSkipped;
  const effectiveInvoices = invoicesUploaded || isMobileView || extensionSkipped;
  
  const points = useMotionValue(0);
  const animated = useSpring(points, { stiffness: 100, damping: 12 });
  const displayedPts = useTransform(animated, v => Math.round(v));

  const [activeStep, setActiveStep] = useState(1);
  const [isSkipping, setIsSkipping] = useState(false);
  
  useEffect(() => {
    if (!effectiveOnboarding) setActiveStep(1);
    else if (!effectiveExtension) setActiveStep(2);
    else if (!effectiveInvoices) setActiveStep(3);
    else setActiveStep(4);
  }, [effectiveOnboarding, effectiveExtension, effectiveInvoices]);
  
  const handleSkip = () => {
    if (activeStep === 2) {
      setExtensionSkipped(true);
      toast.success("Extension step skipped.");
    }
    if (onSkip) {
      onSkip();
    }
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        console.log("Extension response received! Informing parent component.");
        if (onExtensionDetected) {
          onExtensionDetected();
        }
      }
    };
    
    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [onExtensionDetected]);
  

  useEffect(() => {
    if (effectiveOnboarding) {
      awardPoints(supabase, 50, "Completed onboarding");
    }
    if (effectiveExtension && !isMobileView && !extensionSkipped) {
      awardPoints(supabase, 50, "Installed extension");
    }
    if (effectiveInvoices && !extensionSkipped) {
      awardPoints(supabase, 50, "Synced invoices");
    }
  }, [effectiveOnboarding, effectiveExtension, effectiveInvoices, isMobileView, extensionSkipped]);

  useEffect(() => {
    let totalPoints = 0;
    if (effectiveOnboarding) totalPoints += 50;
    if (effectiveExtension && !isMobileView && !extensionSkipped) totalPoints += 50;
    if (effectiveInvoices && !extensionSkipped) totalPoints += 50;
    points.set(totalPoints);
  }, [effectiveOnboarding, effectiveExtension, effectiveInvoices, isMobileView, points, extensionSkipped]);
  
  const totalStepsForHeaderText = isMobileView ? "one" : "three";

  const getStepContent = (stepNum: number) => {
    switch (stepNum) {
      case 1:
        return {
          title: "Complete Onboarding",
          description: "Answer a few quick questions to personalize your experience.",
          icon: <BadgeCheck className="text-white" size={32} />, // Icon color updated for better contrast on gradient
          action: effectiveOnboarding
            ? { text: "Completed", icon: <CheckCircle size={20} /> }
            : { text: "Start", href: "/grocery-onboarding" }
        };
      case 2:
        return {
          title: "Install Extension",
          description: "Connect your shopping data seamlessly.",
          icon: <Chrome className="text-[#10b981]" size={28} />,
          action: effectiveExtension
            ? { text: "Completed", icon: <CheckCircle size={20} /> }
            : { text: "Install", href: "https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob" }
        };
      default:
        return null;
    }
  };

  const earnedPoints = displayedPts.get();

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#e2fff4] to-[#baffe5] dark:from-[#10b981]/5 dark:to-[#009e74]/5 rounded-3xl" />
      
      <motion.div className="relative z-10 p-6 md:p-8">
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h2
            className="text-3xl md:text-4xl font-bold mb-3 text-[#009e74] dark:text-gray-500"
          >
            Get 1 month free in{" "}
            <span className="relative bg-gradient-to-r from-[#10b981] to-[#3effb6] bg-clip-text text-transparent">
              {totalStepsForHeaderText} easy step
              <motion.div className="absolute -top-2 -right-2" animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }} >
                <Sparkles className="text-[#3effb6]" size={20} />
              </motion.div>
            </span>
          </h2>
          
          <p className="text-[#009e74] dark:text-emerald-300 text-lg font-medium">
            Start your smart grocery journey today
          </p>
        </motion.div>

        {earnedPoints > 0 && (
          <motion.div className="flex justify-center mb-8" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3, type: "spring", stiffness: 200 }} >
            <div className="bg-gradient-to-r from-[#00ff9f] to-[#3effb6] p-[3px] rounded-2xl shadow-xl">
              <div className="bg-white dark:bg-gray-900 rounded-2xl px-6 py-3 flex items-center gap-3 shadow-inner">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} >
                  <Zap className="text-[#10b981]" size={24} />
                </motion.div>
                <span className="text-lg font-bold bg-gradient-to-r from-[#10b981] to-[#009e74] bg-clip-text text-transparent">
                  <motion.span>{displayedPts}</motion.span> Points Earned
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {activeStep === 3 && effectiveOnboarding && !effectiveInvoices ? (
          <div className="bg-white/95 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border-2 border-gray-200/80 dark:border-gray-700/50">
            <InvoiceUploader 
              extensionInstalled={effectiveExtension} 
              onSuccess={onUploadClick}
              onSkip={handleSkip} 
            />
          </div>
        ) : (
          <motion.div className="space-y-4 w-full" initial="hidden" animate="visible" variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.15 } } }} >
            {activeStep === 4 ? (
              <motion.div className="relative overflow-hidden bg-gradient-to-br from-[#10b981] to-[#3effb6] rounded-3xl p-8 text-center shadow-2xl" variants={{ hidden: { opacity: 0, scale: 0.9 }, visible: { opacity: 1, scale: 1 } }} transition={{ type: "spring", stiffness: 200, damping: 20 }} >
                 <div className="mb-4">
                  <motion.div className="inline-block p-4 bg-white/30 rounded-full" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }} >
                    <CheckCircle className="text-white" size={40} />
                  </motion.div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">You're All Set!</h3>
                <p className="text-white/90 mb-6">You've unlocked the full power of your smart grocery assistant.</p>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => router.push('/smart_groceries')} className="bg-white text-[#10b981] font-bold py-3 px-8 rounded-xl shadow-lg" >
                  Go to My Grocery Hub
                </motion.button>
              </motion.div>
            ) : isMobileView ? ( 
                // ===================================================================
                // START: NEW MOBILE VIEW UI
                // ===================================================================
                [1].map((stepNum) => {
                  const stepContent = getStepContent(stepNum);
                  if (!stepContent) return null;
                  const { title, description, icon, action } = stepContent;
                  
                  return (
                    <motion.div 
                      key={stepNum}
                      className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg rounded-3xl p-8 text-center flex flex-col items-center shadow-2xl border border-white/50"
                      variants={{ hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0 } }}
                      transition={{ type: "spring", stiffness: 100, damping: 20 }}
                    >
                      <motion.div 
                        className="p-5 mb-6 bg-gradient-to-br from-[#10b981] to-[#3effb6] rounded-full shadow-lg"
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                      >
                        {icon}
                      </motion.div>
                      
                      <h3 className="text-3xl font-bold text-[#009e74] dark:text-emerald-300 tracking-wide mb-4">
                        {title}
                      </h3>
                      
                      <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed mb-8 max-w-sm">
                        {description}
                      </p>

                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="w-full">
                        <Link 
                          href={action.href!} 
                          className="group relative flex items-center justify-center gap-3 w-full max-w-xs mx-auto px-8 py-4 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-gray-800 rounded-2xl text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300"
                        >
                          <span className="relative z-10">{action.text}</span>
                          <ChevronRight size={22} className="relative z-10 group-hover:translate-x-1.5 transition-transform duration-300" />
                        </Link>
                      </motion.div>
                    </motion.div>
                  )
                })
                // ===================================================================
                // END: NEW MOBILE VIEW UI
                // ===================================================================
            ) : ( // DESKTOP VIEW
              [1, 2].map((stepNum) => {
                const stepContent = getStepContent(stepNum);
                if (!stepContent) return null;
                const { title, description, icon, action } = stepContent;
                const isActive = stepNum === activeStep;
                const isCompleted = (stepNum === 1 && effectiveOnboarding) || (stepNum === 2 && effectiveExtension);

                return (
                  <motion.div key={stepNum} className="relative group" variants={{ hidden: { opacity: 0, y: 30, x: -20 }, visible: { opacity: 1, y: 0, x: 0 } }} transition={{ type: "spring", stiffness: 200, damping: 20 }} >
                      <div className={`relative overflow-hidden rounded-2xl transition-all duration-500 ${isActive ? 'bg-white dark:bg-gray-800/90 backdrop-blur-sm border-l-4 border-[#10b981] shadow-2xl scale-[1.02] border-2 border-emerald-300 dark:border-gray-700' : 'bg-white/70 dark:bg-gray-800/60 backdrop-blur-md border-2 border-gray-200/60 dark:border-gray-700/50 hover:bg-white dark:hover:bg-gray-800/80 hover:border-emerald-300/80 shadow-lg hover:shadow-xl' }`} >
                          <div className="flex items-center justify-between p-6">
                            <div className="flex items-center gap-6">
                                <motion.div className={`relative p-4 rounded-2xl transition-all duration-300 shadow-md ${isActive || isCompleted ? 'bg-gradient-to-br from-[#10b981] to-[#3effb6] shadow-xl' : 'bg-gray-100 dark:bg-gray-700 shadow-sm' }`} whileHover={{ scale: 1.05, rotate: [0, -5, 5, 0] }} transition={{ type: "spring", stiffness: 400 }} >
                                <div className={isActive || isCompleted ? "text-white drop-shadow-sm" : "text-[#009e74]"}>{icon}</div>
                                {isActive && !isCompleted && (<motion.div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#10b981] to-[#3effb6]" animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2, repeat: Infinity }} />)}
                                </motion.div>
                                <div className="flex-1">
                                <motion.h4 className="text-xl font-bold text-[#009e74] dark:text-emerald-400 mb-2 flex items-center gap-3" layoutId={`title-${stepNum}`} >
                                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold shadow-sm ${isActive ? 'bg-gradient-to-r from-[#10b981] to-[#3effb6] text-white shadow-lg border-2 border-white/30' : 'bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 border-2 border-gray-400/30' }`} > {stepNum} </span> {title} </motion.h4>
                                <p className="text-[#009e74]/80 dark:text-emerald-400/80 leading-relaxed font-medium">{description}</p>
                                </div>
                            </div>
                            <div className="ml-6 flex items-center gap-4">
                                {stepNum === 2 && !isCompleted && (
                                    <motion.button 
                                        onClick={handleSkip}
                                        disabled={isSkipping}
                                        className="text-sm font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors flex items-center gap-1"
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <X size={14} />
                                        Skip for now
                                    </motion.button>
                                )}
                                {action.icon ? (
                                    <motion.div className="flex items-center gap-3 px-6 py-3 bg-[#e2fff4] dark:bg-emerald-900/50 text-[#009e74] dark:text-emerald-300 font-semibold rounded-xl border-2 border-[#3effb6]/50" initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.5, type: "spring", stiffness: 200 }} > <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }} > {action.icon} </motion.div> <span>{action.text}</span> </motion.div>
                                ) : (
                                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} >
                                    <Link href={action.href!} className="group relative overflow-hidden flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-gray-800 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300" target={action.href?.startsWith('http') ? '_blank' : '_self'} rel="noopener noreferrer" > <span className="relative z-10">{action.text}</span> <ChevronRight size={18} className="relative z-10 group-hover:translate-x-1 transition-transform duration-300" /> <motion.div className="absolute inset-0 bg-white/30" initial={{ x: "-100%" }} whileHover={{ x: "100%" }} transition={{ duration: 0.6 }} /> </Link>
                                    </motion.div>
                                )}
                            </div>
                          </div>
                      </div>
                  </motion.div>
                )
              })
            )}
          </motion.div>
        )}
        <motion.div className="mt-8 flex justify-center items-center space-x-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} >
          {(isMobileView ? [1] : [1, 2, 3]).map((step, index) => {
            const isCompleted = (isMobileView && effectiveOnboarding) || (!isMobileView && activeStep > step);
            const isActive = !isMobileView && activeStep === step;
            return (
              <motion.div key={step} className="relative" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.8 + (index * 0.1) }} >
                <motion.div className={`h-3 rounded-full transition-all duration-500 shadow-sm ${isCompleted ? 'w-12 bg-gradient-to-r from-[#10b981] to-[#3effb6]' : isActive ? 'w-8 bg-gradient-to-r from-[#00ff9f] to-[#3effb6]' : 'w-6 bg-gray-300 dark:bg-gray-600' }`} animate={isActive ? { scale: [1, 1.1, 1], opacity: [1, 0.7, 1] } : {}} transition={{ duration: 2, repeat: isActive ? Infinity : 0 }} />
                {isCompleted && (<motion.div className="absolute inset-0 bg-[#3effb6] rounded-full blur-sm opacity-40" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 2, repeat: Infinity }} />)}
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div className="text-center mt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} >
          <p className="text-sm text-[#009e74] dark:text-emerald-400 font-medium">
            {activeStep === 4 ? "🎉 Setup complete! Welcome to smart grocery shopping." : `${activeStep - 1} of ${isMobileView ? 1 : 3} steps completed`}
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}