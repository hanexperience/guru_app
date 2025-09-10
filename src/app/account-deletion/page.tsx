// AccountDeletionPage.jsx

"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient'; 
import {
    motion,
    useScroll,
    useTransform,
    AnimatePresence,
    useInView,
} from "framer-motion";
import {
    Zap,
    ArrowRight,
    Rocket,
    CheckCircle2,
    Trash2,
    Mail,
} from "lucide-react";
import Link from "next/link";
import AnimatedLogo from "../components/AnimatedLogo";

// Helper component for the header
const Header = ({ isVisible }) => {
    return (
        <motion.header
            className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/50 shadow-sm"
            initial={{ y: -100, opacity: 0 }}
            animate={isVisible ? { y: 0, opacity: 1 } : { y: -100, opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    <div className="flex items-center gap-2">
                        <div className="w-10 h-10">
                            <AnimatedLogo />
                        </div>
                        <span className="font-bold text-xl text-slate-800">Covered</span>
                    </div>
                    <div className="hidden md:flex gap-10 text-slate-700 font-medium">
                    
                        <div className="flex items-center gap-4 text-slate-600">
                           <a href="https://www.facebook.com/people/Enjoy-Covered/61577642515594/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>
                           </a>
                           <a href="https://www.instagram.com/enjoycovered/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.5" y1="6.5" y2="6.5"/></svg>
                           </a>
                        </div>
                    </div>
                    <div>
                        <Link href="https://www.enjoycovered.com/auth/login" target="_blank" rel="noopener noreferrer">
                            <motion.button
                                className="px-6 py-3 text-md font-bold text-slate-900 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] rounded-xl shadow-lg hover:shadow-[#00ff9f]/40"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                LOGIN
                            </motion.button>
                        </Link>
                    </div>
                </div>
            </div>
        </motion.header>
    );
};

// New Hero section for Account Deletion
const DeletionHero = () => {
    return (
        <section className="relative h-[28vh] min-h-[180px]">
            <div className="absolute inset-0 bg-black/70"></div>
            <div className="relative z-20 max-w-7xl mx-auto h-full flex items-center text-left px-6">
                <motion.div className="max-w-2xl">
                    <motion.h1 
                        className="text-5xl md:text-1xl lg:text-6xl font-black tracking-tighter mb-6 text-white" 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <span className="text-[#00ff9f]">Account</span> Deletion
                    </motion.h1>
                    <motion.p 
                        className="max-w-lg text-lg md:text-xl text-slate-200 leading-relaxed font-light" 
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    >
                        Learn how to permanently delete your account and all associated data.
                    </motion.p>
                </motion.div>
            </div>
        </section>
    );
};

// New Section for Deletion Policy
const DeletionPolicyContent = () => {
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.3 });

    const cardVariants = {
        hidden: { opacity: 0, y: 50 },
        visible: (i) => ({
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.6,
                delay: i * 0.1,
            },
        }),
    };

    return (
        <section ref={sectionRef} className="relative z-10 py-24 px-6 bg-white">
            <div className="max-w-4xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* In-App Deletion Card */}
                    <motion.div
                        className="p-8 rounded-3xl bg-gray-50 border border-slate-200 shadow-lg"
                        variants={cardVariants}
                        initial="hidden"
                        animate={isInView ? "visible" : "hidden"}
                        custom={0}
                    >
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 rounded-full bg-slate-200 text-slate-800">
                                <Trash2 size={24} />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-800">In-App Deletion</h3>
                        </div>
                        <p className="text-slate-600 mb-4">
                            You can delete your account directly from within the Covered app.
                        </p>
                        <ul className="text-slate-500 list-decimal list-inside space-y-2 text-lg">
                            <li>Log in to the app on your mobile device.</li>
                            <li>Navigate to the **Profile** or **Settings** page.</li>
                            <li>Find and tap the **"Delete My Account"** button.</li>
                        </ul>
                    </motion.div>

                    {/* Email Deletion Card */}
                    <motion.div
                        className="p-8 rounded-3xl bg-gray-50 border border-slate-200 shadow-lg"
                        variants={cardVariants}
                        initial="hidden"
                        animate={isInView ? "visible" : "hidden"}
                        custom={1}
                    >
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 rounded-full bg-slate-200 text-slate-800">
                                <Mail size={24} />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-800">Request via Email</h3>
                        </div>
                        <p className="text-slate-600 mb-4">
                            If you are unable to access the app, you can send an account deletion request via email.
                        </p>
                        <p className="text-slate-500">
                            Please email us at <a href="mailto:support@enjoycovered.com" className="text-[#00ff9f] hover:underline font-semibold">support@enjoycovered.com</a> with the subject line "Account Deletion Request."
                        </p>
                    </motion.div>
                </div>

                {/* Data Handling Card */}
                <motion.div
                    className="mt-8 p-8 rounded-3xl bg-gray-50 border border-slate-200 shadow-lg"
                    variants={cardVariants}
                    initial="hidden"
                    animate={isInView ? "visible" : "hidden"}
                    custom={2}
                >
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 rounded-full bg-slate-200 text-slate-800">
                            <CheckCircle2 size={24} />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800">Data Deletion & Retention</h3>
                    </div>
                    <p className="text-slate-600 mb-4">
                        Upon successful account deletion, all associated data is permanently removed from our servers.
                    </p>
                    <ul className="list-disc list-inside text-slate-500 space-y-2">
                        <li>Your personal account information (email, nickname, etc.) will be deleted.</li>
                        <li>All user-generated content, including saved recipes, grocery lists, and food waste data, will be removed.</li>
                        <li>Uploaded invoices, receipts, and any associated price data will be permanently erased.</li>
                        <li>Reward points and progress will be deleted.</li>
                    </ul>
                    <p className="text-sm text-slate-400 mt-4">
                        We do not retain any user-identifiable data after your account has been deleted.
                    </p>
                </motion.div>
            </div>
        </section>
    );
};

// Main Page Component
export default function AccountDeletionPage() {
    const [showNav, setShowNav] = useState(false);
    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="bg-white text-slate-800 font-sans">
            <Header isVisible={showNav} />
            <DeletionHero />
            <DeletionPolicyContent />
        </div>
    );
}