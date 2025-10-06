// page.tsx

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


export default function Home() {
    const router = useRouter();
    const pathname = usePathname(); // 2. Get the current path
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkUser = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            
            // 3. This condition now prevents the redirect on the complete-profile page
            if (session && pathname !== '/auth/complete-profile') {
                router.replace('/smart_groceries');
            } else {
                setLoading(false);
            }
        };
        checkUser();
    }, [router, pathname]); // 4. Add pathname to the dependency array

    if (loading) {
        return <div className="flex items-center justify-center h-screen text-slate-800">Loading...</div>;
    }

    return <MarketingPageContent />;
}

// --- HELPER COMPONENTS (UNCHANGED) ---

const Header = ({ isVisible, isMobileApp  }) => {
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
                        <div className="w-10 h-10"><AnimatedLogo /></div>
                        <span className="font-bold text-xl text-slate-800">Covered</span>
                    </div>
                    {/* Navigation links for desktop */}
                    <div className="hidden md:flex gap-10 text-slate-700 font-medium">
                        {/* 🎨 UPDATED: Hover color */}
                        <a href="#features" className="hover:text-[#10b981] transition-colors">Features</a>
                        <a href="#pricing" className="hover:text-[#10b981] transition-colors">Pricing</a>
                        <a href="#" className="hover:text-[#10b981] transition-colors">About</a>
                    </div>
                    {/* Social links visible on all screen sizes */}
                    <div className="flex items-center gap-4 text-slate-600">
                       <a href="https://www.facebook.com/people/Enjoy-Covered/61577642515594/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                           <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>
                       </a>
                        <a href="https://www.instagram.com/enjoycovered/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.5" y1="6.5" y2="6.5"/></svg>
                        </a>                     
                   </div>
                    {!isMobileApp && (
                        <div>
                            {/* 🎨 UPDATED: Button gradient and shadow */}
                            <Link href="http://127.0.0.1:3000/auth/signup"><motion.button className="px-6 py-3 text-md font-bold text-slate-900 bg-gradient-to-r from-[#10b981] to-[#0e9c6f] rounded-xl shadow-lg hover:shadow-[#10b981]/40" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>2 Week Free Trial</motion.button></Link>
                        </div>
                    )}
                </div>
            </div>
        </motion.header>
    );
};

const InfoCard = ({ title, description, imageUrl, index = 0 }) => {
    return (
        <motion.div
            className="relative rounded-3xl shadow-xl overflow-hidden group aspect-square"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: index * 0.1 }}
            viewport={{ once: true, amount: 0.3 }}
        >
            <img src={imageUrl} alt={title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-105" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = 'https://placehold.co/800x800/f3f4f6/374151?text=Image+Not+Found'; }} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-transparent" />
            <div className="relative z-10 flex flex-col justify-end h-full p-8 md:p-12 text-white">
                <h3 className="text-3xl md:text-4xl font-bold text-white mb-4" style={{textShadow: '0 2px 4px rgba(0,0,0,0.5)'}}>{title}</h3>
                <p className="text-lg text-slate-200 leading-relaxed" style={{textShadow: '0 1px 3px rgba(0,0,0,0.5)'}}>{description}</p>
            </div>
        </motion.div>
    );
};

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

const AppStoreButton = ({ store, href }) => {
    const isIOS = store === 'iOS';
    const icon = isIOS ? <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/></svg> : <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.6 16.2a2.4 2.4 0 0 1-3.6 3.6l-1.6-1.6a2.4 2.4 0 0 1 0-3.4l.2-.2a2.4 2.4 0 0 1 3.4 0l1.6 1.6z"/><path d="m14.6 7.4-.2.2a2.4 2.4 0 0 0 0 3.4l1.6 1.6a2.4 2.4 0 0 0 3.6-3.6L18 7.4a2.4 2.4 0 0 0-3.4 0z"/><path d="M10.4 2.2a2.4 2.4 0 0 0-3.6 0L2.2 6.8a2.4 2.4 0 0 0 0 3.6l1.6 1.6a2.4 2.4 0 0 0 3.4 0l4.6-4.6a2.4 2.4 0 0 0 0-3.6zM2.2 13.8l4.6 4.6a2.4 2.4 0 0 0 3.6 0l1.6-1.6a2.4 2.4 0 0 0 0-3.6l-4.6-4.6a2.4 2.4 0 0 0-3.6 0z"/></svg>;
    return (
        <a href={href} target="_blank" rel="noopener noreferrer">
            {/* 🎨 UPDATED: Button gradient and shadow colors */}
            <motion.div className="flex items-center gap-3 bg-gradient-to-r from-[#10b981] to-[#0e9c6f] text-white px-5 py-3 rounded-xl shadow-lg hover:shadow-[#10b981]/50 transition-shadow duration-300" whileHover={{ scale: 1.05, y: -3 }} whileTap={{ scale: 0.95 }}>
                {icon}
                <div className="text-left">
                    <p className="text-xs font-medium opacity-90">GET IT ON</p>
                    <p className="text-xl font-bold leading-tight">{isIOS ? 'App Store' : 'Google Play'}</p>
                </div>
            </motion.div>
        </a>
    );
};

// --- NEW ISOLATED SECTION COMPONENTS ---


const HeroSection = () => {
    const heroRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
    
    const heroBackgroundImages = ["/images/landingimage.png", "/images/landingimage6.png", "/images/landingimage3.png", "/images/shop_mobile.png", "/images/landingimage4.png"];
    const [activeBgIndex] = useFeatureCycle(heroBackgroundImages.length, 5000);
    const textY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
    const [showAppButtons, setShowAppButtons] = useState(false);
    const isMobileApp = useIsMobileApp();

    return (
        <motion.section ref={heroRef} className="relative h-screen min-h-[800px]">
            <AnimatePresence>
               <motion.div
                    key={activeBgIndex}
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${heroBackgroundImages[activeBgIndex]})` }}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                />
            </AnimatePresence>
            <div className="absolute inset-0 bg-black/40"></div>
            {/* Adjusted max-w to be smaller on larger screens */}
            <div className="relative z-20 max-w-6xl mx-auto h-full flex items-center text-left px-6">
                {/* Adjusted max-w to be smaller */}
                <motion.div className="max-w-xl" style={{ y: textY }}>
                    <motion.h1 
                        // Adjusted font sizes for larger screens
                        className="text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-black tracking-tighter mb-4 text-white" 
                    >
                        <motion.div 
                            className="flex flex-col"
                            initial={{ opacity: 0, rotateX: 90 }} 
                            animate={{ opacity: 1, rotateX: 0 }} 
                            transition={{ duration: 1, delay: 0.2 }}
                        >
                            <span className="text-white text-4xl md:text-6xl lg:text-7xl xl:text-8xl">Enjoy&nbsp;</span>
                            {/* 🎨 UPDATED: Text color */}
                            <span style={{color: '#10b981'}}>Covered</span> 
                        </motion.div>
                    </motion.h1>
                    <motion.p 
                        // Adjusted font sizes for larger screens
                        className="max-w-lg text-lg md:text-xl lg:text-2xl text-slate-200 mb-8 leading-relaxed font-light" 
                        initial={{ opacity: 0, y: 30 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8, delay: 0.4 }}
                    >
                       From predicting your shopping list and comparing prices to planning your meals and reducing waste. 
                       {/* 🎨 UPDATED: Text color */}
                       <span className="font-semibold text-[#10b981]">We got you Covered</span> 
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }} className="flex flex-col items-start gap-2 w-full">
                        {isMobileApp ? (
                            // --- THIS IS THE UPDATED PART FOR THE MOBILE APP ---
                            <div className="w-full flex flex-col sm:flex-row items-start gap-4 mt-4">
                                <Link href="/auth/login">
                                    {/* 🎨 UPDATED: Background color and hover */}
                                    <motion.button className="px-8 py-4 text-lg font-bold text-white bg-[#10b981] rounded-xl shadow-lg hover:bg-[#0e9c6f]" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                        Log In
                                    </motion.button>
                                </Link>
                                <Link href="/auth/signup">
                                    {/* 🎨 UPDATED: Text color */}
                                    <motion.button className="px-8 py-4 text-lg font-bold text-[#10b981] bg-white/20 rounded-xl backdrop-blur-sm hover:bg-white/30" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                        Sign Up
                                    </motion.button>
                                </Link>
                            </div>
                        ) : (
                            <>
                                {/* Consolidated desktop view buttons */}
                                <div className="hidden md:flex flex-col items-start">
                                    <Link href="/auth/signup">
                                        <motion.button 
                                            // 🎨 UPDATED: Button gradient and shadow colors
                                            className="group relative inline-flex items-center justify-center px-10 py-4 text-lg font-bold text-slate-900 bg-gradient-to-r from-[#10b981] to-[#0e9c6f] rounded-2xl shadow-2xl shadow-[#10b981]/30 hover:shadow-[#10b981]/50" 
                                            whileHover={{ scale: 1.05 }} 
                                            whileTap={{ scale: 0.95 }}
                                        >
                                            <span className="relative flex items-center gap-4">
                                                <Zap className="w-5 h-5" />
                                                Sign Up for Early Access
                                            </span>
                                        </motion.button>
                                    </Link>
                                    <motion.button
                                        onClick={() => setShowAppButtons(true)}
                                        // 🎨 UPDATED: Hover color
                                        className="mt-4 text-md text-slate-200 hover:text-[#10b981] transition-colors flex items-center gap-2 font-semibold"
                                        whileHover={{ x: 3 }}
                                        animate={{ opacity: showAppButtons ? 0 : 1, y: showAppButtons ? -10 : 0 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <span>Available on Mobile (Beta)</span>
                                        <ArrowRight className="w-5 h-5" />
                                    </motion.button>
                                    <AnimatePresence>
                                        {showAppButtons && (
                                            <motion.div
                                                className="mt-4 flex flex-row gap-4"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: 10 }}
                                            >
                                                <AppStoreButton store="iOS" href="https://apps.apple.com" />
                                                <AppStoreButton store="Android" href="https://play.google.com" />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                                {/* Removed redundant mobile buttons for desktop view */}
                            </>
                        )}
                    </motion.div>
                </motion.div>
            </div>
        </motion.section>
    );
};

const FeaturesSection = () => {
    const infoFeatures = useMemo(() => [
        { title: "Your Budget is Covered.", description: "Save money and cut waste. We find the best deals and help you use what you already have, so you only buy what you need.", imageUrl: "/images/screenshots/shop_mobile.png" },
        { title: "Your Time is Covered.", description: "Reclaim your week. Our app predicts your shopping list and automates meal planning, giving you back precious hours.", imageUrl: "/images/screenshots/compare.png" },
        { title: "Dinner is Covered.", description: "End the “what’s for dinner?” rut. Get meal ideas based on your pantry and preferences, and rediscover the joy of cooking.", imageUrl: "/images/screenshots/dash.png" },
        { title: "Your Community is Covered.", description: "Shop smart and give back. Reduce waste while unlocking exclusive rewards from local businesses in your community.", imageUrl: "/images/screenshots/rewards.png" },
    ], []);

    return (
        <section id="features" className="relative z-10 py-24 px-6 bg-white">
           {/* New max-width container */}
           <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 md:mb-20">
            <motion.h2 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-6 leading-tight" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                <span className="text-slate-700">From Aisle to Plate, We've Got You&nbsp;</span>
                {/* 🎨 UPDATED: Text color */}
                <span style={{color: "#10b981"}}>Covered.</span>
            </motion.h2>
            <motion.p className="text-lg md:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                We lift the mental load of the weekly grocery grind, so you can shop smart, eat well, and feel good.
            </motion.p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {infoFeatures.map((feature, index) => (
                <InfoCard key={feature.title} {...feature} index={index}/>
            ))}
        </div>
        </div>
    </section>
    );
};

const PricingSection = ({ isMobileApp }) => {
    return (
        <section id="pricing" className={`relative px-6 bg-gray-100 ${isMobileApp ? 'py-16' : 'py-24'}`}>
            {/* New max-width container */}
            <div className="max-w-6xl mx-auto text-center">
                <motion.h2 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-6 leading-tight" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <span className="text-slate-700">Simple Pricing. Complete&nbsp;</span>
                    {/* 🎨 UPDATED: Text color */}
                    <span style={{color: "#10b981"}}>Peace of Mind.</span>
                </motion.h2>
                <motion.div className="inline-block bg-white rounded-3xl p-8 md:p-12 border border-slate-200/50 shadow-2xl mt-8 w-full max-w-lg" initial={{ opacity: 0, y: 50, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                    <p className="text-lg md:text-xl font-semibold text-slate-800">Covered Premium</p>
                    <p className="text-5xl md:text-6xl font-black tracking-tighter my-4 text-slate-900">$3.99<span className="text-xl font-semibold text-slate-500">/month</span></p>
                    {/* 🎨 UPDATED: Text color */}
                    <p className="text-md md:text-lg text-[#10b981] font-semibold mb-6">Includes a 2 week free trial</p>
                    <div className="space-y-3 text-left my-8">
                        {/* 🎨 UPDATED: Icon color */}
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#10b981]" /><span>Stay organised with lists that write themselves.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#10b981]" /><span>Save time with shopping predictions.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#10b981]" /><span>Save money with in-app price comparisons.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#10b981]" /><span>Easily track and reduce your food waste.</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-[#10b981]" /><span>Unlock exclusive rewards from local shops.</span></div>
                    </div>
                    {/* 🎨 UPDATED: Button gradient and shadow colors */}
                    <Link href="http://127.00.01:3000/auth/signup"><motion.button className="w-full bg-gradient-to-r from-[#10b981] to-[#0e9c6f] px-10 py-4 text-lg font-bold text-slate-900 rounded-2xl shadow-xl shadow-[#10b981]/30 hover:shadow-[#10b981]/50" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>Free Trial</motion.button></Link>
                </motion.div>
            </div>
        </section>
    );
};

const CTASection = ({ isMobileApp }) => {
    return (
        <section className={`relative px-6 text-center bg-gray-50 ${isMobileApp ? 'py-16' : 'py-24'}`}>
            {/* New max-width container */}
            <div className="max-w-6xl mx-auto">
                <motion.div className="bg-white rounded-3xl p-12 md:p-16 border border-slate-200/50 shadow-xl" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    <motion.h2 className="text-4xl md:text-5xl font-black tracking-tighter mb-6" initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} viewport={{ once: true }}>
                        <span className="text-slate-700">Ready to Get</span>
                        {/* 🎨 UPDATED: Text color */}
                        <span style={{color: "#10b981"}}> Covered?</span>
                    </motion.h2>
                    <Link href="/auth/login"><motion.button 
                        // 🎨 UPDATED: Button gradient and shadow colors
                        className="bg-gradient-to-r from-[#10b981] to-[#0e9c6f] px-10 py-4 text-lg font-bold text-slate-900 rounded-2xl shadow-2xl shadow-[#10b981]/30 hover:shadow-[#10b981]/50 group" 
                        whileHover={{ scale: 1.05 }} 
                        whileTap={{ scale: 0.95 }} 
                        initial={{ opacity: 0, y: 20 }} 
                        whileInView={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8, delay: 0.6 }} 
                        viewport={{ once: true }}
                    >
                        <span className="flex items-center gap-4"><Rocket className="w-5 h-5" />COMING SOON</span>
                    </motion.button></Link>
               </motion.div>
               <motion.div className="mt-8 text-center text-slate-500" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
                    {/* 🎨 UPDATED: Hover color */}
                    <Link href="/privacy" className="text-sm hover:text-[#10b981] transition-colors">Privacy Policy</Link>
               </motion.div>
            </div>
        </section>
    );
};

// --- SIMPLIFIED MARKETING PAGE CONTAINER ---

const MarketingPageContent = () => {
    const [showNav, setShowNav] = useState(false);
    const isMobileApp = useIsMobileApp(); // Get the mobile status here

    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div style={{ scrollBehavior: 'smooth' }}>
            {/* Pass isMobileApp as a prop to the child components */}
            <Header isVisible={showNav} isMobileApp={isMobileApp} />
            <HeroSection />
            <FeaturesSection />
            <PricingSection isMobileApp={isMobileApp} />
            <CTASection isMobileApp={isMobileApp} />
        </div>
    );
};