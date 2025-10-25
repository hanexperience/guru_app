// /app/terms-of-use/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import AnimatedLogo from "../../components/AnimatedLogo"; // Assumes path is correct

const TermsOfUse = () => {
    // This hook is used to animate the header
    const [showNav, setShowNav] = useState(false);
    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Header component from your privacy page
    const Header = ({ isVisible }) => (
        <motion.header
            className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/50 shadow-sm"
            initial={{ y: -100, opacity: 0 }}
            animate={isVisible ? { y: 0, opacity: 1 } : { y: -100, opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    <Link href="/">
                        <motion.button 
                            className="flex items-center gap-2 text-slate-700 hover:text-[#00ff9f] transition-colors font-medium"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <ArrowLeft className="w-5 h-5" />
                            <span className="text-md">Back to Home</span>
                        </motion.button>
                    </Link>
                    <div className="flex items-center gap-2">
                       <div className="w-10 h-10">
                            <AnimatedLogo />
                        </div>
                        <span className="font-bold text-xl text-slate-800">Covered</span>
                    </div>
                </div>
            </div>
        </motion.header>
    );

    // Hero header from your privacy page, modified for Terms
    const HeroHeader = () => (
        <div className="relative py-32 md:py-48 bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 text-center">
            <div className="absolute inset-0 opacity-20">
                <div className="w-64 h-64 bg-[#00ff9f] rounded-full blur-[100px] absolute top-10 left-10"></div>
                <div className="w-64 h-64 bg-purple-300 rounded-full blur-[100px] absolute bottom-10 right-10"></div>
            </div>
            <div className="relative z-10 max-w-4xl mx-auto px-6">
                <motion.h1 
                    className="text-5xl md:text-7xl font-black tracking-tighter text-slate-800 mb-4"
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                >
                    Terms of Use (EULA)
                </motion.h1>
                <motion.p 
                    className="text-lg text-slate-600 max-w-2xl mx-auto"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                >
                    Effective Date: 08/08/2025
                </motion.p>
            </div>
        </div>
    );
    
    // Re-using your PrivacySection component, renamed for clarity
    const TermsSection = ({ title, children }) => (
        <div className="mb-12">
            <h2 className="text-3xl font-black text-slate-800 mb-4 tracking-tight">{title}</h2>
            <div className="text-slate-600 space-y-4">
                {children}
            </div>
        </div>
    );

    return (
        <div className="relative overflow-hidden">
            <Header isVisible={showNav} />
            <HeroHeader />
            <section className="relative z-10 max-w-4xl mx-auto px-6 py-16 md:py-24 bg-white rounded-3xl shadow-2xl -mt-20">
                
                <TermsSection title="1. Acceptance of Terms">
                    <p>
                        This End User License Agreement ("EULA" or "Terms") is a binding legal agreement between you and Covered ("we", "our", "us"). By downloading, installing, or using the Covered mobile application (the "App"), you agree to be bound by these Terms. If you do not agree, do not use the App.
                    </p>
                </TermsSection>

                <TermsSection title="2. License">
                    <p>
                        We grant you a limited, non-exclusive, non-transferable, revocable license to use the App for your personal, non-commercial purposes on devices that you own or control, as permitted by the Apple App Store and Google Play Store terms.
                    </p>
                </TermsSection>

                {/* --- THIS IS THE SECTION APPLE CARES ABOUT --- */}
                <TermsSection title="3. Subscriptions and Payments">
                    <p>
                        The App may offer subscriptions ("Covered Premium") that provide access to enhanced features.
                    </p>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Billing and Auto-Renewal</h3>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Payment will be charged to your Apple ID or Google Play account at confirmation of purchase.</li>
                        <li>Subscriptions automatically renew for the same price and duration period (e.g., monthly) unless auto-renew is turned off at least 24 hours before the end of the current period.</li>
                        <li>Your account will be charged for renewal within 24 hours prior to the end of the current period.</li>
                    </ul>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Cancellation</h3>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>You may manage or cancel your subscription by going to your App Store or Google Play account settings after purchase.</li>
                        <li>Any unused portion of a free trial period, if offered, will be forfeited when you purchase a subscription.</li>
                    </ul>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Price Changes</h3>
                    <p>
                        We reserve the right to change subscription prices. We will provide you with reasonable notice of any price changes by posting the new prices in the App or by sending you an email notification.
                    </p>
                </TermsSection>
                {/* --- END OF CRITICAL SECTION --- */}

                <TermsSection title="4. User Accounts">
                    <p>
                        You are responsible for maintaining the confidentiality of your account login information and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.
                    </p>
                </TermsSection>

                <TermsSection title="5. Prohibited Conduct">
                    <p>You agree not to:</p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Use the App for any illegal purpose.</li>
                        <li>Reverse-engineer, decompile, or attempt to extract the source code of the App.</li>
                        <li>Use any automated system or software to extract data (scrape) from the App.</li>
                        <li>Transmit any viruses, worms, or malicious code.</li>
                        <li>Interfere with the servers or networks connected to the App.</li>
                    </ul>
                </TermsSection>

                <TermsSection title="6. Intellectual Property">
                    <p>
                        The App, including its design, graphics, code, and content, is owned by us and protected by copyright, trademark, and other intellectual property laws. You are only granted a license to use it, as stated in Section 2.
                    </p>
                </TermsSection>

                <TermsSection title="7. Privacy Policy">
                    <p>
                        Your use of the App is also governed by our Privacy Policy, which explains how we collect, use, and share your information. You can read it here: <Link href="/privacy-policy" className="text-blue-600 underline">Privacy Policy</Link>.
                    </p>
                </TermsSection>
                <TermsSection title="8. Disclaimers and Liability">
                    <p>
                        The App is provided "as is" without any warranties. We do not guarantee that the App will be error-free or uninterrupted. To the fullest extent permitted by law, we disclaim all liability for any damages or losses arising from your use of the App.
                    </p> 
                </TermsSection>

                <TermsSection title="9. Termination">
                    <p>
                        We may terminate or suspend your access to the App at any time, without prior notice, if you breach these Terms. Upon termination, your right to use the App will immediately cease.
                    </p>
                </TermsSection>

                <TermsSection title="10. Governing Law">
                    <p>
                        These Terms are governed by and construed in accordance with the laws of Victoria, Australia, without regard to its conflict of law principles.
                    </p>
                </TermsSection>
                
                <TermsSection title="11. Changes to Terms">
                    <p>
                        We may update these Terms from time to time. You will be notified via the app or email of any material changes. Continued use of the App after such changes constitutes your acceptance of the new Terms.
                    </p>
                </TermsSection>

                <TermsSection title="12. Contact Us">
                    <p>
                        If you have any questions or concerns about these Terms, please contact us at:
                        <br/><span className="font-semibold text-slate-800">support@enjoycovered.com</span>
                    </p>
                </TermsSection>
            </section>
        </div>
    );
};

export default TermsOfUse;