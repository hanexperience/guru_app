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
import { usePlatformDetection } from "../hooks/usePlatformDetection"; // CHANGE: Import the new hook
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
    const platform = usePlatformDetection(); // CHANGE: Use the new hook

    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 text-gray-900 font-sans overflow-x-hidden relative">
            <Header isVisible={showNav} platform={platform} /><HeroSection platform={platform} />
            <FeaturesSection />
            <PricingSection platform={platform} />
            <CTASection platform={platform} />
        </div>
    );
};

const Header = ({ isVisible, platform }) => {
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
                        <div className="w-12 h-12"><AnimatedLogo /></div>
                    </div>
                    <div className={`gap-10 text-slate-700 font-medium ${platform.isNativeApp ? 'hidden' : 'hidden md:flex'}`}>
                        <a href="#features" onClick={(e) => handleScroll(e, 'features')} className="hover:text-[#00ff9f] transition-colors">Features</a>
                        <a href="#pricing" onClick={(e) => handleScroll(e, 'pricing')} className="hover:text-[#00ff9f] transition-colors">Pricing</a>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-4 text-slate-600">
                           <a href="https://www.facebook.com/people/Enjoy-Covered/61577642515594/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-[#00ff9f] transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg></a>
                           <a href="https://www.instagram.com/enjoycovered/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-[#00ff9f] transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.5" y1="6.5" y2="6.5"/></svg></a>
                        </div>
                        {platform.isDesktop && (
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
const HeroSection = ({ platform }) => {
    const heroRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
    const textY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);

    // Only apply parallax on non-native platforms
    const parallaxStyle = !platform.isNativeApp ? { y: textY } : {};

const AppStoreButtons = () => (
    <div className="w-full flex flex-col items-center justify-center gap-4 mt-4">
        {platform.isAndroid && (
            <a href="https://play.google.com/store/apps/details?id=com.covered.app&hl=en">
                <motion.button 
                    className="px-6 py-3 text-base font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30 flex items-center gap-3"
                    whileHover={{ scale: 1.05 }} 
                    whileTap={{ scale: 0.95 }}
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3 2v20l18-10L3 2z"/>
                    </svg>
                    <span className="text-base font-bold text-gray-800">Get it on Google Play</span>
                </motion.button>
            </a>
        )}
        {/* {platform.isIOS && (
             <a href="https://apps.apple.com/au/app/covered-grocery-shopping-app/id65034870 Covered - Grocery Shopping App">
                <motion.button 
                    className="px-6 py-3 text-base font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30 flex items-center gap-3"
                    whileHover={{ scale: 1.05 }} 
                    whileTap={{ scale: 0.95 }}
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                       <path d="M12.01 18.23c-.76 0-1.5-.2-2.19-.61-.68-.42-1.22-.98-1.59-1.66-.37-.69-.56-1.46-.56-2.31 0-.84.2-1.6.59-2.28.39-.68.93-1.22 1.6-1.61.69-.39 1.45-.59 2.28-.59.2 0 .4.01.6.04.18.02.36.05.52.1.17.05.32.11.47.19.14.08.28.17.42.28.12.1.24.21.36.33-.14.11-.28.23-.42.36-.14.13-.28.27-.42.42-.14.15-.28.3-.42.45-.14.15-.27.3-.4.43-.15.15-.28.29-.4.42-.13.13-.24.26-.35.39-.11.13-.2.26-.29.39-.09.13-.17.26-.23.38-.07.13-.12.26-.16.39-.04.13-.07.26-.09.39-.02.13-.03.26-.03.39 0 .15.02.3.05.45.03.15.08.3.14.45.06.15.14.3.23.44.09.14.2.28.32.41.12.13.26.25.42.36.16.11.33.21.52.29.19.08.39.15.61.19.22.04.45.07.69.07.76 0 1.5-.2 2.19-.61.68-.42 1.22-.98 1.59-1.66.37-.69.56-1.46.56-2.31 0-.04 0-.09-.01-.13-.01-.04-.01-.09-.02-.13-.01-.04-.02-.09-.04-.13-.02-.04-.04-.09-.06-.13-.18-1.2-.56-2.22-1.14-3.08-.58-.86-1.32-1.52-2.2-1.99-.44-.23-.9-.4-1.38-.51-.48-.11-.98-.16-1.48-.16-.92 0-1.78.16-2.58.48-.8.32-1.49.79-2.07 1.41-.58.62-1.03 1.36-1.33 2.21-.3.85-.45 1.77-.45 2.76 0 1.13.25 2.16.74 3.08.49.92 1.16 1.7 2 2.33.84.63 1.8 1.1 2.86 1.4.29.08.58.15.88.19.3.04.6.06.9.06.26 0 .52-.02.78-.05.26-.03.51-.08.75-.14.24-.06.48-.14.7-.22.23-.08.44-.18.65-.29.21-.11.4-.24.58-.38.18-.14.35-.29-.5-.45-.15-.16-.28-.33-.4-.51.12-.18.22-.37.31-.57.09-.2.16-.4.21-.61.05-.21-.08-.42-.08-.63 0-.3-.04-.59-.11-.87-.07-.28-.18-.54-.31-.79-.13-.25-.29-.48-.48-.69-.19-.21-.4-.4-.64-.56-.24-.16-.49-.3-.76-.41-.27-.11-.55-.19-.84-.24-.29-.05-.58-.08-.88-.08-.26 0-.52.02-.78.05-.26-.03-.51-.08-.75-.14-.24-.06-.48-.14-.7.22-.23-.08-.44.18-.65.29-.21-.11-.4-.24.58-.38-.18-.14-.35-.29-.5-.45-.15-.16-.28-.33-.4-.51-.12-.18-.22-.37.31-.57-.09-.2-.16-.4-.21-.61-.05-.21-.08-.42-.08-.63 0-.32.05-.62.14-.91.09-.29.23-.56.4-.81.17-.25.38-.47.61-.67.23-.2.48-.38.75-.52.27-.14.56-.25.86-.33.3-.08.6-.14.92-.17.32-.03.63-.05.95-.05.78 0 1.5.19 2.16.56.66.37 1.2.9 1.62 1.57.42.67.63 1.45.63 2.34 0 .8-.19 1.54-.56 2.22-.37.68-.9 1.23-1.58 1.64-.68.41-1.44.61-2.28.61zM14.9 4.31c.02.09.04.18.04.28 0 .46-.16.88-.47 1.25-.31.37-.7.56-1.15.56-.09 0-.18-.01-.28-.04-.42-.11-.77-.32-1.05-.64-.28-.32-.42-.7-.42-1.15 0-.44.16-.84.48-1.21.32-.37.7-.56 1.15-.56.09 0 .18.01.28.04.1.02.19.05.28.09.1.04.18.08.26.14.08.06.15.12.21.19.06.07.11.14.16.22z"/>
                    </svg>
                    <span className="text-base font-bold text-gray-800">Download on the App Store</span>
                </motion.button>
            </a>
        )} */}
        <div className="flex items-center gap-4">
            <Link href="/auth/login">
                <motion.button 
                    className="px-6 py-3 text-base font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30"
                    whileHover={{ scale: 1.05 }} 
                    whileTap={{ scale: 0.95 }}
                >
                    <span className="text-base font-bold text-gray-800">Log In</span>
                </motion.button>
            </Link>
            <Link href="/auth/signup">
                <motion.button 
                    className="px-6 py-3 text-base font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30"
                    whileHover={{ scale: 1.05 }} 
                    whileTap={{ scale: 0.95 }}
                >
                    <span className="text-base font-bold text-gray-800">Sign Up</span>
                </motion.button>
            </Link>
        </div>
    </div>
);

    return (
        <motion.section ref={heroRef} id="home" className="relative h-screen min-h-[800px] overflow-hidden">
            <div
                className="absolute inset-0"
                style={{ background: "linear-gradient(180deg, #ff332b 0%, #f1b341 100%)" }}
            ></div>
            <motion.div 
                className="relative z-20 h-full flex flex-col items-center justify-center text-center px-1"
                style={parallaxStyle}
            >
                <motion.div
                    className="w-32 h-32 md:w-40 md:h-40 mb-20"
                    initial={{ scale: 2 }}
                    animate={{ scale: 2 }}
                    transition={{ duration: 30, repeat: Infinity, repeatType: "reverse", ease: "linear" }}
                >
                    <AnimatedLogo className="w-full h-full" />
                </motion.div>
                <div className="flex flex-col items-center">
                    <motion.h1 
                        className="text-6xl md:text-8xl font-black tracking-tighter leading-none text-white mb-4"
                    >
                        <motion.div 
                            className="text-6xl md:text-8xl text-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]" 
                            initial={{ opacity: 0, y: 20 }} 
                            animate={{ opacity: 1, y: 0 }} 
                            transition={{ duration: 1, delay: 0.2 }}
                        >
                            <span className="text-white">Covered</span>
                        </motion.div>
                    </motion.h1>
                    <motion.p 
                        className="max-w-xl text-xl md:text-2xl leading-relaxed font-bold text-white mb-10"
                        initial={{ opacity: 0, y: 20 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8, delay: 0.4 }}
                        style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}
                    >
                        Eat Well, Spend Less, Enjoy More
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }}>
                        {/* --- CHANGE: Conditional button rendering based on platform --- */}
                        {platform.isNativeApp ? (
                            <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-4 mt-4">
                                <Link href="/auth/login">
                                    <motion.button 
                                        className="px-6 py-3 text-base font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30"
                                        whileHover={{ scale: 1.05 }} 
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <GradientText className="text-base font-bold">Log In</GradientText>
                                    </motion.button>
                                </Link>
                                <Link href="/auth/signup">
                                    <motion.button 
                                        className="px-6 py-3 text-base font-bold bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30"
                                        whileHover={{ scale: 1.05 }} 
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <GradientText className="text-base font-bold">Sign Up</GradientText>
                                    </motion.button>
                                </Link>
                                
                            </div>
                        ) : platform.isMobileBrowser ? (
                            <AppStoreButtons />
                        ) : (
                            <div className="flex flex-col items-center gap-4">
                                <a href="https://enjoycovered.com/auth/signup">
                                    <motion.button 
                                        className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-black text-white bg-gradient-to-r from-[#2bff88] to-[#10b981] rounded-2xl shadow-2xl shadow-emerald-500/50 hover:shadow-emerald-400/70"
                                        whileHover={{ scale: 1.05 }} 
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <span className="relative flex items-center gap-3">
                                            <Zap className="w-5 h-5" />
                                            Sign Up for Early Access
                                            <ArrowRight className="w-5 h-5" />
                                        </span>
                                    </motion.button>
                                </a>
                                <a href="https://enjoycovered.com/auth/login">
                                    <motion.button
                                        className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-black text-white bg-gradient-to-r from-[#2bff88] to-[#10b981] rounded-2xl shadow-2xl shadow-emerald-500/50 hover:shadow-emerald-400/70"
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <span className="relative flex items-center gap-3">
                                            Log In
                                        </span>
                                    </motion.button>
                                </a>
                            </div>
                        )}
                    </motion.div>
                </div>
            </motion.div>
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
        { title: "Instant Price Comparison", description: "Compare prices between Coles and Woolworths instantly to find the best deals.", imageUrl: "images/screenshots/compare_mobile.png", color: "emerald" },
    ], []);

    return (
        <section id="features" className="relative z-10 max-w-7xl mx-auto px-6 py-24">
            <div className="text-center mb-20">
                <motion.h2 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter mb-8 leading-tight text-center flex flex-col items-center" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <span className="text-[#2bff88]">Shopping</span><span className="text-gray-900">Made Simple</span>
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

const PricingSection = ({ platform }) => {
    // Determine the price based on the platform
    let displayPrice = "$3.99"; // Default web price
    if (platform.isNativeApp) {
        if (platform.isIOS) {
            displayPrice = "$4.99"; // Price for iOS App
        } else if (platform.isAndroid) {
            displayPrice = "$3.99"; // Price for Android App
        }
    }

    return (
        <section id="pricing" className={`relative px-6 bg-gray-100 ${platform.isNativeApp ? 'py-16' : 'py-24'}`}>
            <div className="max-w-6xl mx-auto text-center">
                <motion.h2 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-6 leading-tight" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <span className="text-slate-700">Simple Pricing. Complete</span><span style={{color: "#2bff88"}}>Peace of Mind.</span>
                </motion.h2>
                <motion.div className="inline-block bg-white rounded-3xl p-8 md:p-12 border border-slate-200/50 shadow-2xl mt-8 w-full max-w-lg" initial={{ opacity: 0, y: 50, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                    <p className="text-lg md:text-xl font-semibold text-slate-800">Covered Premium</p>
                    
                    {/* --- CHANGE: Use the dynamic displayPrice variable --- */}
                    <p className="text-5xl md:text-6xl font-black tracking-tighter my-4 text-slate-900">
                        {displayPrice}
                        <span className="text-xl font-semibold text-slate-500">/month</span>
                    </p>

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
                            Free Trial (no card required)
                        </motion.button>
                    </a>
                </motion.div>
            </div>
        </section>
    );
};


const CTASection = ({ platform }) => {
    return (
        <section
            id="about"
            className={`relative px-6 text-center ${platform.isNativeApp ? 'py-16' : 'py-24'}`}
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
                            <span className="flex items-center gap-4"><Rocket className="w-5 h-5" />Free Trial (no card required)</span>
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