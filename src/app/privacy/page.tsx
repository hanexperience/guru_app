// /app/privacy/page.tsx
"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowLeft } from "lucide-react";
import Link from "next/link";
import AnimatedLogo from "../../components/AnimatedLogo";

const PrivacyPolicy = () => {
    // This hook is used to animate the header
    const [showNav, setShowNav] = useState(false);
    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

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
                    Privacy Policy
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
    
    const PrivacySection = ({ title, children }) => (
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
                <PrivacySection title="1. What We Collect">
                    <p>
                        Covered ("we", "our", or "us") respects your privacy and is committed to protecting your personal information. This Privacy Policy outlines how we collect, use, store, and share information when you use our app, services, and website (collectively, the "Platform").
                    </p>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Personal Information</h3>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Name, email address, and password when you sign up</li>
                        <li>Preferences such as dietary needs, household size, and shopping habits</li>
                    </ul>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Usage & Device Data</h3>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>App usage statistics, device type, and technical diagnostics</li>
                    </ul>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Retail & Loyalty Integrations</h3>
                    <p>With your permission, we may collect:</p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Store loyalty card numbers (e.g. Flybuys, Everyday Rewards)</li>
                        <li>Shopping data from connected accounts (e.g. Woolworths, Coles)</li>
                    </ul>
                </PrivacySection>

                <PrivacySection title="2. How We Use Your Information">
                    <p>
                        We never sell your personal information. Your trust is our priority.
                        We use your information to:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Help you track your groceries, expiry dates, and meal plans</li>
                        <li>Provide recipe suggestions and personalised offers</li>
                        <li>Compare prices and build smarter shopping lists</li>
                        <li>Improve the Covered platform and overall customer experience</li>
                        <li>Send optional reminders, tips, or product updates</li>
                    </ul>
                    <h3 className="text-xl font-bold text-slate-700 mt-8 mb-2">Anonymised Data: What It Is & Why It Benefits You</h3>
                    <p>
                        To make Covered even better, we sometimes use anonymised data — this means any information that personally identifies you (like your name, email, or address) is removed or scrambled so it can’t be traced back to you.
                        We may share this anonymised data with trusted third parties (like food brands, local grocers, or researchers) to:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Understand trends in grocery shopping, food waste, or dietary preferences</li>
                        <li>Improve product offerings, deals, and rewards that matter to you</li>
                        <li>Help local businesses design better experiences and offers for your community</li>
                        <li>Inform sustainability efforts, such as reducing food waste or packaging use</li>
                    </ul>
                    <p>
                        By sharing anonymised insights, you help shape a smarter, more rewarding shopping experience—without compromising your privacy.
                    </p>
                </PrivacySection>

                <PrivacySection title="3. Sharing and Disclosure">
                    <p>
                        We do not sell or rent your personal information to third parties.
                        We may share:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Anonymised, aggregated insights with trusted partners (e.g. grocery retailers) to help improve their services and user experiences</li>
                        <li>Loyalty and rewards data with selected retailers only if you connect your membership account</li>
                    </ul>
                    <p>
                        We only share data that is required to deliver a feature you've opted into, and only with providers who comply with strict data protection standards.
                    </p>
                </PrivacySection>

                <PrivacySection title="4. Data Security and Storage">
                    <p>
                        We store your data securely using encrypted services. Access is limited to authorised team members and partners who are bound by confidentiality obligations.
                        You can request access to your data, correct any inaccuracies, or request deletion by contacting us at support@enjoycovered.com.
                    </p>
                </PrivacySection>

                <PrivacySection title="5. Your Rights">
                    <p>
                        As an Australian resident (and where applicable under GDPR), you have the right to:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Access your personal information</li>
                        <li>Request correction or deletion</li>
                        <li>Withdraw consent or unsubscribe from communications</li>
                        <li>File a complaint with the Office of the Australian Information Commissioner (OAIC)</li>
                    </ul>
                </PrivacySection>

                <PrivacySection title="6. Data Retention">
                    <p>
                        We retain your information only as long as necessary to provide you with Covered’s services or to comply with legal obligations. You can request deletion of your data at any time.
                    </p>
                </PrivacySection>

                <PrivacySection title="7. Children’s Privacy">
                    <p>
                        Covered is not designed for children under 18. We do not knowingly collect personal information from children.
                    </p>
                </PrivacySection>

                <PrivacySection title="8. Policy Updates">
                    <p>
                        We may update this policy from time to time. You will be notified via the app or email of any material changes.
                    </p>
                </PrivacySection>
                
                <PrivacySection title="9. Contact Us">
                    <p>
                        If you have any questions or concerns about this Privacy Policy or your personal data, please contact us at:
                        <br/><span className="font-semibold text-slate-800">support@enjoycovered.com</span>
                    </p>
                </PrivacySection>
            </section>
        </div>
    );
};

export default PrivacyPolicy;