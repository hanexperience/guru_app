// blended_page.tsx

"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import { useRouter, usePathname } from 'next/navigation';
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
} from "lucide-react";
import Link from "next/link";
import AnimatedLogo from "../components/AnimatedLogo";
import { useIsMobileApp } from "../hooks/useIsMobileApp";
import GradientText from './components/GradientText';

// --- Helper Functions and Custom Hooks ---

const useFeatureCycle = (featureCount, intervalTime) => {
    const [activeIndex, setActiveIndex] = useState(0);
    useEffect(() => {
        const interval = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % featureCount);
        }, intervalTime);
        return () => clearInterval(interval);
    }, [featureCount, intervalTime]);
    return [activeIndex, setActiveIndex];
};


// --- Core Authentication and Routing Component ---

export default function Home() {
    const router = useRouter();
    const pathname = usePathname();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkUser = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (session && pathname !== '/auth/complete-profile') {
                router.replace('/smart_groceries');
            } else {
                setLoading(false);
            }
        };
        checkUser();
    }, [router, pathname]);

    if (loading) {
        return <div className="flex items-center justify-center h-screen bg-gray-50 text-slate-800">Loading...</div>;
    }

    return <MarketingPageContent />;
}


// --- Marketing Page and New UI Components ---

const MarketingPageContent = () => {
    const [showNav, setShowNav] = useState(false);
    const isMobileApp = useIsMobileApp(); // Critical hook from old script

    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 text-gray-900 font-sans overflow-x-hidden relative">
            <Header isVisible={showNav} isMobileApp={isMobileApp} />
            <HeroSection isMobileApp={isMobileApp} />
            <FeaturesSection />
            <PricingSection isMobileApp={isMobileApp} />
            <CTASection isMobileApp={isMobileApp} />
        </div>
    );
};

const Header = ({ isVisible, isMobileApp }) => {
    const handleScroll = (e, targetId) => {
        e.preventDefault();
        const targetElement = document.getElementById(targetId);
        if (targetElement) {
            const headerHeight = 80;
            const offsetTop = targetElement.getBoundingClientRect().top + window.scrollY - headerHeight;
            window.scrollTo({ top: offsetTop, behavior: 'smooth' });
        }
    };

    return (
        <motion.header
            className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/50 shadow-sm"
            initial={{ y: -100, opacity: 0 }}
            animate={isVisible ? { y: 0, opacity: 1 } : { y: -100, opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    <div className="flex items-center gap-2 cursor-pointer" onClick={(e) => handleScroll(e, 'home')}>
                         <div className="w-24 h-24" style={{ marginTop: '16px' }}><AnimatedLogo /></div>
                    </div>
                    {/* Hiding links on mobile and in mobile app mode, only showing on desktop marketing page */}
                    <div className={`gap-10 text-slate-700 font-medium ${isMobileApp ? 'hidden' : 'hidden md:flex'}`}>
                        <a href="#features" onClick={(e) => handleScroll(e, 'features')} className="hover:text-[#00ff9f] transition-colors">Features</a>
                        <a href="#pricing" onClick={(e) => handleScroll(e, 'pricing')} className="hover:text-[#00ff9f] transition-colors">Pricing</a>
                    </div>
                    <div className="flex items-center gap-4">
                        {/* FIX: Removed the conditional hiding class. The social links will now show in all modes (desktop and mobile app). */}
                        <div className="flex items-center gap-4 text-slate-600">
                           <a href="https://www.facebook.com/people/Enjoy-Covered/61577642515594/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-[#00ff9f] transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg></a>
                           <a href="https://www.instagram.com/enjoycovered/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-[#00ff9f] transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.5" y1="6.5" y2="6.5"/></svg></a>
                        </div>
                        {!isMobileApp && (
                             <a href="https://enjoycovered.com/auth/signup">
                                <motion.button className="px-6 py-3 text-md font-bold text-slate-900 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] rounded-xl shadow-lg hover:shadow-[#00ff9f]/40" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                    2 Week Free Trial
                                </motion.button>
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </motion.header>
    );
};

const HeroSection = ({ isMobileApp }) => {
    const heroRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });

    // Removed: heroBackgroundImages, useFeatureCycle, activeBgIndex
    const textY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
    // Removed: showAppButtons state, as it wasn't used in the original logic anyway

    return (
        <motion.section ref={heroRef} id="home" className="relative h-screen min-h-[800px] overflow-hidden">
            {/* Removed: AnimatePresence block for background images */}

            {/* Background Gradient Overlay */}
            <div
                className="absolute inset-0"
                style={{
                    background: "linear-gradient(180deg, #ff332b 0%, #f1b341 100%)"
                }}
            ></div>


            {/* Centered Logo (Background Element) */}
            <motion.div 
                // FIX: Added overflow-hidden to contain the logo
                className="absolute inset-0 flex items-center justify-center z-10 opacity-40 overflow-hidden" 
                initial={{ scale: isMobileApp ? 2 : 1 }} 
                // FIX: Setting scale to 2.5 for desktop and 1.5 for mobile for better containment
                animate={{ scale: isMobileApp ? 3 : 2.5 }} 
                transition={{ duration: 30, repeat: Infinity, repeatType: "reverse" }}
            >
                {/* FIX: Adjusted the wrapper size for desktop view */}
                <div className={isMobileApp ? "w-[150vw] h-[150vw] flex items-center justify-center" : "w-[120vw] h-[120vw] flex items-center justify-center"}>
                    <AnimatedLogo className="w-full h-full" />
                </div>
            </motion.div>

            {/* Centered Content (Text/Buttons) */}
            {/* FIX: Changed items-end to items-center to center content vertically, and removed pb-24 */}
            <div className="relative z-20 max-w-7xl mx-auto h-full flex items-center justify-center text-center px-6">
                <div className="flex flex-col items-center">
                    <motion.h1 
                        className="text-6xl md:text-8xl lg:text-9xl xl:text-[10rem] font-black tracking-tighter mb-8 leading-none text-white" 
                        style={{ y: textY }}
                    >
                        <motion.div 
                            // FIX: Using an arbitrary utility class for a strong, visible glow effect.
                            className="text-6xl md:text-8xl lg:text-9xl xl:text-[10rem] text-center drop-shadow-[0_0_10px_rgba(0,0,0,0.4)]" 
                            initial={{ opacity: 0, rotateX: 90 }} 
                            animate={{ opacity: 1, rotateX: 0 }} 
                            transition={{ duration: 1, delay: 0.2 }}
                        >
                            <span className="text-[#10b981]"><GradientText>COVERED</GradientText></span>
                        </motion.div>
                    </motion.h1>
                    <motion.p 
                        className="max-w-xl text-xl md:text-2xl lg:text-3xl mb-12 leading-relaxed font-bold text-white"
                        initial={{ opacity: 0, y: 30 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8, delay: 0.4 }}
                        style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}
                    >
                        A <span className="font-black" style={{ color: '#2bff88' }}>smarter grocery experience</span> that saves you money, reduces waste, and unlocks exclusive rewards. All in one fresh platform.
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }}>
                        {isMobileApp ? (
                            <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-4 mt-4">
                                {/* Log In Button (Now matches Sign Up style - FIX 4) */}
                                <Link href="/auth/login">
                                    <motion.button 
                                        className="px-8 py-4 text-lg font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30" // Matched style
                                        whileHover={{ scale: 1.05 }} 
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <GradientText className="text-lg font-bold">Log In</GradientText> {/* Matched text style */}
                                    </motion.button>
                                </Link>
                                
                                {/* Sign Up Button (Translucent Background with Gradient Text) */}
                                <Link href="/auth/signup">
                                    <motion.button 
                                        className="px-8 py-4 text-lg font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30" 
                                        whileHover={{ scale: 1.05 }} 
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <GradientText className="text-lg font-bold">Sign Up</GradientText>
                                    </motion.button>
                                </Link>
                            </div>
                        ) : (
                            <>
                                <a href="https://enjoycovered.com/auth/signup">
                                    <motion.button 
                                        // 1. Keep text-white
                                        // 2. Change background gradient to use the custom hex codes
                                        className="group relative inline-flex items-center justify-center px-12 py-6 text-xl font-black text-white 
                                                bg-gradient-to-r from-[#2bff88] to-[#10b981] 
                                                rounded-2xl shadow-2xl shadow-emerald-500/50 hover:shadow-emerald-400/70" 
                                        whileHover={{ scale: 1.05 }} 
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <span className="relative flex items-center gap-4">
                                            <Zap className="w-7 h-7" />
                                            Sign Up for Early Access
                                            <motion.div animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity, repeatType: "reverse" }}>
                                                <ArrowRight className="w-7 h-7" />
                                            </motion.div>
                                        </span>
                                    </motion.button>
                                </a>
                            </>
                        )}
                    </motion.div>
                </div>
            </div>
        </motion.section>
    );
};

const InfoCard = ({ title, description, imageUrl, index = 0, accentColor = "emerald" }) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, amount: 0.3 });
    const borderColors = {
        emerald: "border-emerald-400 hover:border-emerald-500",
        blue: "border-blue-600 hover:border-blue-700",
        orange: "border-orange-600 hover:border-orange-700"
    };
    return (
        <motion.div ref={ref} className={`relative rounded-3xl shadow-2xl overflow-hidden group aspect-square border-4 ${borderColors[accentColor]} transition-all`} initial={{ opacity: 0, y: 50 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: index * 0.1 }}>
            <img src={imageUrl} alt={title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-110" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = 'https://placehold.co/800x800/10b981/ffffff?text=Image'; }} />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" />
            <div className="relative z-10 flex flex-col justify-end h-full p-8 md:p-12 text-white">
                <h3 className="text-3xl md:text-5xl font-black text-white mb-4 leading-tight" style={{textShadow: '0 4px 8px rgba(0,0,0,0.8)'}}>{title}</h3>
                <p className="text-lg md:text-xl font-bold text-gray-100 leading-relaxed" style={{textShadow: '0 2px 6px rgba(0,0,0,0.7)'}}>{description}</p>
            </div>
        </motion.div>
    );
};

const FeaturesSection = () => {
    const infoFeatures = useMemo(() => [
        { title: "Unified Store Access", description: "Browse Woolworths & Coles side-by-side—no more app-switching or missed deals.", imageUrl: "images/screenshots/pc2.png", color: "emerald" },
        { title: "Next-Shop Predictions", description: "we predict what you'll need next, so you never run out.", imageUrl: "images/screenshots/smart1.png", color: "blue" },
        { 
            title: "Community Cookbooks", 
            description: "Create and share your own digital cookbooks with friends, family, and the community..", 
            imageUrl: "images/screenshots/cookbook2.png", 
            color: "orange" 
        },
        { title: "Instant Price Comparison", description: "Compare prices between Coles and Woolworths instantly to find the best deals.", imageUrl: "images/screenshots/compare.png", color: "emerald" },
    ], []);

    return (
        <section id="features" className="relative z-10 max-w-7xl mx-auto px-6 py-24">
            <div className="text-center mb-20">
                {/* FIX: Added flex flex-col items-center to ensure the text wraps and centers correctly */}
                <motion.h2 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter mb-8 leading-tight text-center flex flex-col items-center" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <span className="text-[#2bff88]">Shopping&nbsp;</span><span className="text-gray-900">Made Simple</span>
                </motion.h2>
                <motion.p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto leading-relaxed font-bold" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                    Discover how Covered transforms your grocery routine with powerful, easy-to-use tools.
                </motion.p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {infoFeatures.map((feature, index) => <InfoCard key={feature.title} {...feature} index={index} />)}
            </div>
        </section>
    );
};

const PricingSection = ({ isMobileApp }) => {
    return (
        <section id="pricing" className={`relative px-6 bg-gray-100 ${isMobileApp ? 'py-16' : 'py-24'}`}>
            <div className="max-w-6xl mx-auto text-center">
                <motion.h2 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-6 leading-tight" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <span className="text-slate-700">Simple Pricing. Complete&nbsp;</span><span style={{color: "#2bff88"}}>Peace of Mind.</span>
                </motion.h2>
                <motion.div className="inline-block bg-white rounded-3xl p-8 md:p-12 border border-slate-200/50 shadow-2xl mt-8 w-full max-w-lg" initial={{ opacity: 0, y: 50, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                    <p className="text-lg md:text-xl font-semibold text-slate-800">Covered Premium</p>
                    <p className="text-5xl md:text-6xl font-black tracking-tighter my-4 text-slate-900">$3.99<span className="text-xl font-semibold text-slate-500">/month</span></p>
                    <p className="text-md md:text-lg text-emerald-600 font-semibold mb-6">Includes a 2 week free trial</p>
                    <div className="space-y-3 text-left my-8">
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#00ff9f]" /><span>Stay organised with lists that write themselves.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#00ff9f]" /><span>Save time with shopping predictions.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#00ff9f]" /><span>Save money with in-app price comparisons.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#00ff9f]" /><span>Easily track and reduce your food waste.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#00ff9f]" /><span>Unlock exclusive rewards from local shops.</span></div>
                    </div>
                    <a href="https://enjoycovered.com/auth/signup">
                        <motion.button className="w-full bg-gradient-to-r from-[#2bff88] to-[#3effb6] px-10 py-4 text-lg font-bold text-slate-900 rounded-2xl shadow-xl shadow-[#00ff9f]/30 hover:shadow-[#00ff9f]/50" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            Free Trial
                        </motion.button>
                    </a>
                </motion.div>
            </div>
        </section>
    );
};

const CTASection = ({ isMobileApp }) => {
    return (
        <section
            id="about"
            className={`relative px-6 text-center ${isMobileApp ? 'py-16' : 'py-24'}`}
            style={{
                background: "linear-gradient(180deg, #f1b341 0%, #ff332b 100%)"
            }}
        >
            <div className="max-w-6xl mx-auto flex flex-col items-center">
                <motion.div className="bg-white rounded-3xl p-12 md:p-16 border border-slate-200/50 shadow-xl w-full max-w-2xl flex flex-col items-center" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <motion.h2 className="text-4xl md:text-5xl font-black tracking-tighter mb-6 text-center flex flex-col items-center" initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                        <span className="text-slate-700">Ready to Get</span><span style={{ color: "#00ff9f" }}> Covered?</span>
                    </motion.h2>
                    <a href="https://enjoycovered.com/auth/login">
                        <motion.button className="bg-gradient-to-r from-[#00ff9f] to-[#3effb6] px-10 py-4 text-lg font-bold text-slate-900 rounded-2xl shadow-2xl shadow-[#00ff9f]/30 hover:shadow-[#00ff9f]/50 group" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }} viewport={{ once: true }}>
                            <span className="flex items-center gap-4"><Rocket className="w-5 h-5" />COMING SOON</span>
                        </motion.button>
                    </a>
                </motion.div>
                <motion.div className="mt-8 text-center text-white/70" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <Link href="/privacy" className="text-sm hover:text-[#00ff9f] transition-colors">Privacy Policy</Link>
                </motion.div>
            </div>
        </section>
    );
};