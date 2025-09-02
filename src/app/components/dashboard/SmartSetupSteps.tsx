"use client";

import React, { useEffect, useState } from "react";
import {
  Chrome,
  CheckCircle,
  BadgeCheck,
  ChevronRight,
  Sparkles,
  Zap
} from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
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
}

export default function SmartSetupSteps({
  userId,
  extensionInstalled,
  invoicesUploaded,
  onboardingComplete,
  onUploadClick,
  isMobileView = false,
}: SmartSetupStepsProps) {
  const router = useRouter();

  const effectiveOnboarding = onboardingComplete;
  const effectiveExtension = extensionInstalled || isMobileView;
  const effectiveInvoices = invoicesUploaded || isMobileView;
  
  const [earnedPoints, setEarnedPoints] = useState(0);
  const points = useMotionValue(0);
  const animated = useSpring(points, { stiffness: 100, damping: 12 });
  const displayedPts = useTransform(animated, v => Math.round(v));

  const [activeStep, setActiveStep] = useState(1);
  
  useEffect(() => {
    if (!effectiveOnboarding) setActiveStep(1);
    else if (!effectiveExtension) setActiveStep(2);
    else if (!effectiveInvoices) setActiveStep(3);
    else setActiveStep(4);
  }, [effectiveOnboarding, effectiveExtension, effectiveInvoices]);

  useEffect(() => {
    if (effectiveOnboarding) {
      awardPoints(supabase, 50, "Completed onboarding").then(newTotal => {
        if (typeof newTotal === 'number') setEarnedPoints(newTotal);
      });
    }
  }, [effectiveOnboarding]);

  useEffect(() => {
    if (effectiveExtension && !isMobileView) {
      awardPoints(supabase, 50, "Installed extension").then(newTotal => {
        if (typeof newTotal === 'number') setEarnedPoints(newTotal);
      });
    }
  }, [effectiveExtension, isMobileView]);

  useEffect(() => {
    if (effectiveInvoices) {
      awardPoints(supabase, 50, "Synced invoices").then(newTotal => {
        if (typeof newTotal === 'number') setEarnedPoints(newTotal);
      });
    }
  }, [effectiveInvoices]);

  useEffect(() => {
    points.set(earnedPoints);
  }, [earnedPoints, points]);
  
  const totalStepsForHeaderText = isMobileView ? "one" : "three";

  const getStepContent = (stepNum: number) => {
    switch (stepNum) {
      case 1:
        return {
          title: "Complete Onboarding",
          description: "Answer a few quick questions to personalize your experience.",
          icon: <BadgeCheck className="text-[#10b981]" size={28} />,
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
            ? { text: "Installed", icon: <CheckCircle size={20} /> }
            : { text: "Install", href: "https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob" }
        };
      default:
        return null;
    }
  };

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
          <motion.h2
            // FIX: The main header now has a solid, readable color.
            className="text-3xl md:text-4xl font-bold mb-3 text-[#009e74] dark:text-gray-500"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            Get 1 month free in{" "}
            {/* FIX: The gradient is now applied ONLY to this span for a highlight effect. */}
            <span className="relative bg-gradient-to-r from-[#10b981] to-[#3effb6] bg-clip-text text-transparent">
              {totalStepsForHeaderText} easy steps
              <motion.div className="absolute -top-2 -right-2" animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }} >
                <Sparkles className="text-[#3effb6]" size={20} />
              </motion.div>
            </span>
          </motion.h2>
          
          <motion.p
            className="text-[#009e74] text-lg font-medium"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Start your smart grocery journey today
          </motion.p>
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

        {activeStep === 3 && effectiveOnboarding && effectiveExtension && !effectiveInvoices ? (
          <div className="bg-white/95 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border-2 border-gray-200/80 dark:border-gray-700/50">
            <InvoiceUploader extensionInstalled={effectiveExtension} completedSteps={{ profile: effectiveOnboarding, goals: effectiveExtension, woolworths: effectiveExtension, coles: effectiveInvoices }} onSuccess={onUploadClick} />
          </div>
        ) : (
          <motion.div className="space-y-4 w-full" initial="hidden" animate="visible" variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.15 } } }} >
            {activeStep === 4 ? (
              <motion.div className="relative overflow-hidden bg-gradient-to-br from-[#10b981] to-[#3effb6] rounded-3xl p-8 text-center shadow-2xl" variants={{ hidden: { opacity: 0, scale: 0.9 }, visible: { opacity: 1, scale: 1 } }} transition={{ type: "spring", stiffness: 200, damping: 20 }} >
                <div className="absolute inset-0 overflow-hidden">{[...Array(6)].map((_, i) => ( <motion.div key={i} className="absolute w-2 h-2 bg-white/30 rounded-full" animate={{ x: [0, 100, 0], y: [0, -50, 0], opacity: [0, 1, 0] }} transition={{ duration: 3, repeat: Infinity, delay: i * 0.5, ease: "easeInOut" }} style={{ left: `${20 + (i * 15)}%`, top: `${30 + (i * 10)}%` }} /> ))} </div>
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 200 }}> <CheckCircle size={64} className="text-white mx-auto mb-4 drop-shadow-lg" /> </motion.div>
                <motion.h3 className="text-3xl font-bold text-white mb-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} > All Steps Complete! </motion.h3>
                <motion.p className="text-white/80 mb-6 text-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} > You're all set—let's head to your Grocery Hub. </motion.p>
                <motion.button onClick={() => router.push("/smart_groceries")} className="group relative overflow-hidden bg-white text-[#009e74] px-8 py-4 rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} >
                  <span className="relative z-10 flex items-center gap-2"> Go to Grocery Hub <ChevronRight className="group-hover:translate-x-1 transition-transform" size={20} /> </span>
                </motion.button>
              </motion.div>
            ) : isMobileView ? ( // MOBILE VIEW
              (() => {
                const stepContent = getStepContent(1);
                if (!stepContent) return null;
                const { title, description, icon, action } = stepContent;
                return (
                  <motion.div className="relative overflow-hidden" variants={{ hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0 } }} transition={{ type: "spring", stiffness: 200, damping: 20 }} >
                    <div className="relative bg-white/95 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border-2 border-gray-200/60 dark:border-gray-700/30">
                      <div className="absolute inset-0 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] rounded-3xl p-[3px] opacity-80"><div className="bg-white dark:bg-gray-800 rounded-3xl w-full h-full shadow-inner" /></div>
                      <div className="relative z-10 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <motion.div className="p-4 rounded-2xl bg-gradient-to-br from-[#10b981] to-[#3effb6] shadow-lg" whileHover={{ scale: 1.05 }} transition={{ type: "spring", stiffness: 400 }} > <div className="text-white">{icon}</div> </motion.div>
                          <div className="flex-1">
                            <h4 className="text-xl font-bold text-[#009e74] dark:text-white mb-1">{title}</h4>
                            <p className="text-[#009e74]/80 dark:text-gray-300 text-sm leading-relaxed font-medium">{description}</p>
                          </div>
                        </div>
                        <div className="ml-4">
                          {action.icon ? (
                            <motion.div className="flex items-center gap-2 px-4 py-2 bg-[#e2fff4] dark:bg-[#10b981]/10 text-[#009e74] dark:text-[#3effb6] font-semibold rounded-xl border-2 border-[#3effb6]/50 dark:border-[#10b981]/50" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: "spring" }} > {action.icon} <span className="text-sm">{action.text}</span> </motion.div>
                          ) : (
                            <Link href={action.href}>
                              <motion.div className="group flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} > <span>{action.text}</span> <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" /> </motion.div>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })()
            ) : ( // DESKTOP VIEW
              [1, 2].map((stepNum) => {
                const stepContent = getStepContent(stepNum);
                if (!stepContent) return null;
                const { title, description, icon, action } = stepContent;
                const isActive = stepNum === activeStep;
                const isCompleted = (stepNum === 1 && effectiveOnboarding) || (stepNum === 2 && effectiveExtension);
                return (
                  <motion.div key={stepNum} className="relative group" variants={{ hidden: { opacity: 0, y: 30, x: -20 }, visible: { opacity: 1, y: 0, x: 0 } }} transition={{ type: "spring", stiffness: 200, damping: 20 }} >
                    <motion.div className="absolute inset-0 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] opacity-0 group-hover:opacity-20 rounded-2xl blur-xl transition-opacity duration-500" initial={false} />
                    <div className={`relative overflow-hidden rounded-2xl shadow-xl transition-all duration-500 ${isActive ? 'bg-white backdrop-blur-sm border-l-4 border-[#10b981] shadow-2xl scale-[1.02] border-2 border-gray-200/80' : 'bg-white/80 backdrop-blur-sm border-2 border-gray-200/60 hover:bg-white hover:border-gray-300/80' }`} >
                      <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] ${isActive ? 'opacity-100' : 'opacity-40'} transition-opacity`} />
                      <div className="flex items-center justify-between p-6">
                        <div className="flex items-center gap-6">
                          <motion.div className={`relative p-4 rounded-2xl transition-all duration-300 shadow-md ${isActive || isCompleted ? 'bg-gradient-to-br from-[#10b981] to-[#3effb6] shadow-xl' : 'bg-gray-100 shadow-sm' }`} whileHover={{ scale: 1.05, rotate: [0, -5, 5, 0] }} transition={{ type: "spring", stiffness: 400 }} >
                            <div className={isActive || isCompleted ? "text-white drop-shadow-sm" : "text-[#009e74]"}>{icon}</div>
                            {isActive && !isCompleted && (<motion.div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#10b981] to-[#3effb6]" animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2, repeat: Infinity }} />)}
                          </motion.div>
                          <div className="flex-1">
                            <motion.h4 className="text-xl font-bold text-[#009e74] mb-2 flex items-center gap-3" layoutId={`title-${stepNum}`} >
                              <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold shadow-sm ${isActive ? 'bg-gradient-to-r from-[#10b981] to-[#3effb6] text-white shadow-lg border-2 border-white/30' : 'bg-gray-300 text-gray-700 border-2 border-gray-400/30' }`} > {stepNum} </span> {title} </motion.h4>
                            <p className="text-[#009e74]/80 leading-relaxed font-medium">{description}</p>
                          </div>
                        </div>
                        <div className="ml-6">
                          {action.icon ? (
                            <motion.div className="flex items-center gap-3 px-6 py-3 bg-[#e2fff4] text-[#009e74] font-semibold rounded-xl border-2 border-[#3effb6]/50" initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.5, type: "spring", stiffness: 200 }} > <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }} > {action.icon} </motion.div> <span>{action.text}</span> </motion.div>
                          ) : (
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} >
                              {action.href.startsWith("http") ? (
                                <a href={action.href} className="group relative overflow-hidden flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300" target="_blank" rel="noopener noreferrer" > <span className="relative z-10">{action.text}</span> <ChevronRight size={18} className="relative z-10 group-hover:translate-x-1 transition-transform duration-300" /> <motion.div className="absolute inset-0 bg-white/20" initial={{ x: "-100%" }} whileHover={{ x: "100%" }} transition={{ duration: 0.6 }} /> </a>
                              ) : (
                                <Link href={action.href}>
                                  <div className="group relative overflow-hidden flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300" > <span className="relative z-10">{action.text}</span> <ChevronRight size={18} className="relative z-10 group-hover:translate-x-1 transition-transform duration-300" /> <motion.div className="absolute inset-0 bg-white/20" initial={{ x: "-100%" }} whileHover={{ x: "100%" }} transition={{ duration: 0.6 }} /> </div>
                                </Link>
                              )}
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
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
                <motion.div className={`h-3 rounded-full transition-all duration-500 shadow-sm ${isCompleted ? 'w-12 bg-gradient-to-r from-[#10b981] to-[#3effb6]' : isActive ? 'w-8 bg-gradient-to-r from-[#00ff9f] to-[#3effb6]' : 'w-6 bg-gray-300' }`} animate={isActive ? { scale: [1, 1.1, 1], opacity: [1, 0.7, 1] } : {}} transition={{ duration: 2, repeat: isActive ? Infinity : 0 }} />
                {isCompleted && (<motion.div className="absolute inset-0 bg-[#3effb6] rounded-full blur-sm opacity-40" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 2, repeat: Infinity }} />)}
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div className="text-center mt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} >
          <p className="text-sm text-[#009e74] font-medium">
            {activeStep === 4 ? "🎉 Setup complete! Welcome to smart grocery shopping." : `${activeStep - 1} of ${isMobileView ? 1 : 3} steps completed`}
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}