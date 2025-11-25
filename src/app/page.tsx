"use client";

import React, { useRef, useState, useEffect } from "react";
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import {
    motion,
    useScroll,
    useTransform,
    useInView,
} from "framer-motion";
import {
    Zap,
    ArrowRight,
    Rocket,
    CheckCircle2,
    ChefHat,
    BookOpen,
    TrendingUp,
    History,
    Heart,
    Sparkles,
    Facebook,
    Instagram,
    Lock,      // Added
    Timer,     // Added
    Calendar,  // Added
    Star       // Added
} from "lucide-react";
import Link from "next/link";
import AnimatedLogo from "../components/AnimatedLogo";
import { usePlatformDetection } from "../hooks/usePlatformDetection"; 

// --- Core Authentication and Routing Component ---
export default function Home() {
    const router = useRouter();
    const pathname = usePathname();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkUserAndRedirect = async () => {
            // 1. Check Session
            const { data: { session } } = await supabase.auth.getSession();
            
            if (session && pathname !== '/auth/complete-profile') {
                try {
                    // 2. Fetch User's Pillar Choice
                    const { data: userProfile } = await supabase
                        .from('users')
                        .select('pillar_choice')
                        .eq('user_id', session.user.id)
                        .single();

                    // 3. Smart Redirect
                    if (userProfile?.pillar_choice === 'Cook') {
                        router.replace('/cookbook');
                    } else {
                        // Default to Save (smart_groceries) for 'save' or null
                        router.replace('/smart_groceries');
                    }
                } catch (error) {
                    // Fallback if fetch fails
                    router.replace('/smart_groceries');
                }
            } else {
                // No session, show Landing Page
                setLoading(false);
            }
        };

        checkUserAndRedirect();
    }, [router, pathname]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-orange-50 text-slate-800">
                <div className="w-32 h-32">
                    <AnimatedLogo />
                </div>
            </div>
        );
    }

    return <MarketingPageContent />;
}

const MarketingPageContent = () => {
    const [showNav, setShowNav] = useState(false);
    const platform = usePlatformDetection(); 

    useEffect(() => {
        const handleScroll = () => { setShowNav(window.scrollY > 100); };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 text-gray-900 font-sans overflow-x-hidden relative selection:bg-orange-200 selection:text-orange-900">
            <Header isVisible={showNav} platform={platform} />
            <HeroSection platform={platform} />
            <CreatorCommunitySection />

            <SmartToolsSection />
            <PricingSection platform={platform} />
            <CTASection platform={platform} />
        </div>
    );
};

// --- Components ---

const Header = ({ isVisible, platform }: { isVisible: boolean, platform: any }) => {
    const handleScroll = (e: any, targetId: string) => {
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
            className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-orange-100/50 shadow-sm"
            initial={{ y: -100, opacity: 0 }}
            animate={isVisible ? { y: 0, opacity: 1 } : { y: -100, opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20"> 
                    <div className="flex items-center gap-2 cursor-pointer" onClick={(e) => handleScroll(e, 'home')}>
                        <div className="w-10 h-10"><AnimatedLogo /></div>
                        <span className="font-black text-xl tracking-tight text-slate-900">Covered</span>
                    </div>
                    
                    <div className={`gap-8 text-slate-600 font-semibold text-sm ${platform.isNativeApp ? 'hidden' : 'hidden md:flex'}`}>
                        <a href="#creators" onClick={(e) => handleScroll(e, 'creators')} className="hover:text-orange-500 transition-colors">Creators</a>
                        <a href="#editions" onClick={(e) => handleScroll(e, 'editions')} className="hover:text-orange-500 transition-colors">Editions</a>
                        <a href="#tools" onClick={(e) => handleScroll(e, 'tools')} className="hover:text-orange-500 transition-colors">Shopping Tools</a>
                        <a href="#pricing" onClick={(e) => handleScroll(e, 'pricing')} className="hover:text-orange-500 transition-colors">Pricing</a>
                    </div>

                    <div className="flex items-center gap-6">
                        {/* Social Links */}
                        <div className="flex items-center gap-4 text-slate-500">
                           <a href="https://www.facebook.com/people/Enjoy-Covered/61577642515594/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-orange-500 transition-colors transform hover:scale-110">
                               <Facebook className="w-5 h-5" />
                           </a>
                           <a href="https://www.instagram.com/enjoycovered/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-orange-500 transition-colors transform hover:scale-110">
                               <Instagram className="w-5 h-5" />
                           </a>
                        </div>

                        {platform.isDesktop && (
                             <a href="https://enjoycovered.com/auth/signup">
                                <motion.button 
                                    className="px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-red-500 rounded-full shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50" 
                                    whileHover={{ scale: 1.05 }} 
                                    whileTap={{ scale: 0.95 }}
                                >
                                    Join Free
                                </motion.button>
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </motion.header>
    );
};

const GreenButton = ({ href, children, icon: Icon, rightIcon: RightIcon, className = "" }: any) => {
    const MotionButton = (
        <motion.button
            className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-black text-slate-900 bg-[#2bff88] rounded-2xl shadow-xl shadow-emerald-500/20 hover:shadow-emerald-500/40 w-full transition-all border-2 border-[#2bff88] hover:bg-[#1eff80]"
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
        >
            <span className="relative flex items-center justify-center gap-3">
                {Icon && <Icon className="w-5 h-5" />}
                {children}
                {RightIcon && <RightIcon className="w-5 h-5" />}
            </span>
        </motion.button>
    );

    if (href) {
        return <a href={href} className={`w-full max-w-sm sm:w-auto ${className}`}>{MotionButton}</a>;
    }

    return <div className={`w-full max-w-sm sm:w-auto ${className}`}>{MotionButton}</div>;
};

// --- Helper Component for Mobile Web ---

const AppStoreButtons = ({ platform }: { platform: any }) => (
    <div className="w-full flex flex-col items-center justify-center gap-4 mt-8 max-w-sm">
        
        {platform.isOnAndroidDevice && (
            <GreenButton 
                href="https://play.google.com/store/apps/details?id=com.covered.app&hl=en"
                icon={() => <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 2v20l18-10L3 2z"/></svg>}
            >
                Get it on Google Play
            </GreenButton>
        )}

        {platform.isOnIOSDevice && (
             <GreenButton 
                href="https://apps.apple.com/us/app/enjoy-covered/id6754002136"
                icon={() => <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12.01 18.23c-.76 0-1.5-.2-2.19-.61-.68-.42-1.22-.98-1.59-1.66-.37-.69-.56-1.46-.56-2.31 0-.84.2-1.6.59-2.28.39-.68.93-1.22 1.6-1.61.69-.39 1.45-.59 2.28-.59.2 0 .4.01.6.04.18.02.36.05.52.1.17.05.32.11.47.19.14.08.28.17.42.28.12.1.24.21.36.33-.14.11-.28.23-.42.36-.14.11-.28.23-.42.36-.14.13-.28.27-.42.42-.14.15-.28.3-.42.45-.14.15-.27.3-.4.43-.15.15-.28.29-.4.42-.13.13-.24.26-.35.39-.11.13-.2.26-.29.39-.09.13-.17.26-.23.38-.07.13-.12.26-.16.39-.04.13-.07.26-.09.39-.02.13-.03.26-.03.39 0 .15.02.3.05.45.03.15.08.3.14.45.06.15.14.3.23.44.09.14.2.28.32.41.12.13.26.25.42.36.16.11.33.21.52.29.19.08.39.15.61.19.22.04.45.07.69.07.76 0 1.5-.2 2.19-.61.68-.42 1.22-.98 1.59-1.66.37-.69.56-1.46.56-2.31 0-.04 0-.09-.01-.13-.01-.04-.01-.09-.02-.13-.01-.04-.02-.09-.04-.13-.02-.04-.04-.09-.06-.13-.18-1.2-.56-2.22-1.14-3.08-.58-.86-1.32-1.52-2.2-1.99-.44-.23-.9-.4-1.38-.51-.48-.11-.98-.16-1.48-.16-.92 0-1.78.16-2.58.48-.8.32-1.49.79-2.07 1.41-.58.62-1.03 1.36-1.33 2.21-.3.85-.45 1.77-.45 2.76 0 1.13.25 2.16.74 3.08.49.92 1.16 1.7 2 2.33.84.63 1.8 1.1 2.86 1.4.29.08.58.15.88.19.3.04.6.06.9.06.26 0 .52-.02.78-.05.26-.03.51-.08.75-.14.24-.06.48-.14.7.22.23-.08.44.18-.65.29-.21-.11-.4-.24.58-.38-.18-.14-.35-.29-.5-.45-.15-.16-.28-.33-.4-.51-.12-.18-.22-.37.31-.57-.09-.2-.16-.4-.21-.61-.05-.21-.08-.42-.08-.63 0-.32.05-.62.14-.91.09-.29.23-.56.4-.81.17-.25.38-.47.61-.67.23-.2.48-.38.75-.52.27-.14.56-.25.86-.33.3-.08.6-.14.92-.17.32-.03.63-.05.95-.05.78 0 1.5.19 2.16.56.66.37 1.2.9 1.62 1.57.42.67.63 1.45.63 2.34 0 .8-.19 1.54-.56 2.22-.37.68-.9 1.23-1.58 1.64-.68.41-1.44.61-2.28.61zM14.9 4.31c.02.09.04.18.04.28 0 .46-.16.88-.47 1.25-.31.37-.7.56-1.15.56-.09 0-.18-.01-.28-.04-.42-.11-.77-.32-1.05-.64-.28-.32-.42-.7-.42-1.15 0-.44.16-.84.48-1.21.32-.37.7-.56 1.15-.56.09 0 .18.01.28.04.1.02.19.05.28.09.1.04.18.08.26.14.08.06.15.12.21.19.06.07.11.14.16.22z"/></svg>}
            >
                Download on the App Store
            </GreenButton>
        )}
        
        <div className="flex gap-2 mt-2 w-full">
             <Link href="/auth/login" className="w-1/2">
                 <motion.button className="w-full py-3 rounded-xl bg-white/20 backdrop-blur-md border border-white/40 text-white font-bold text-sm" whileTap={{scale:0.95}}>Login</motion.button>
             </Link>
             <Link href="/auth/signup" className="w-1/2">
                 <motion.button className="w-full py-3 rounded-xl bg-white text-orange-600 font-bold text-sm" whileTap={{scale:0.95}}>Sign Up</motion.button>
             </Link>
        </div>
    </div>
);


// --- Hero Section ---

const HeroSection = ({ platform }: { platform: any }) => {
    const heroRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
    const textY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
    
    const parallaxStyle = !platform.isNativeApp ? { y: textY } : {};

    return (
        <motion.section ref={heroRef} id="home" className="relative h-[85vh] min-h-[800px] overflow-hidden rounded-b-[3rem] shadow-2xl">
            <div
                className="absolute inset-0 z-0"
                style={{ background: "linear-gradient(180deg, #ff332b 0%, #f1b341 100%)" }}
            ></div>
            
            <div className="absolute top-20 left-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-40 right-10 w-96 h-96 bg-yellow-300/20 rounded-full blur-3xl"></div>

            <motion.div 
                className="relative z-20 h-full flex flex-col items-center justify-center text-center px-4 pb-20" 
                style={parallaxStyle}
            >
                <motion.div
                    className="w-40 h-40 mb-10 flex items-center justify-center"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.8, type: "spring" }}
                >
                    <AnimatedLogo className="w-full h-full" />
                </motion.div>

                <div className="flex flex-col items-center max-w-4xl mx-auto">
                    {/* NEW: Small "Incoming" Badge */}
                    <motion.a 
                        href="#editions"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1, duration: 0.5 }}
                        className="mb-6 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/10 backdrop-blur-md border border-white/20 text-white text-sm font-bold hover:bg-black/20 transition-colors cursor-pointer group"
                    >
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                        </span>
                        Edition 001 Dropping Soon. <span className="group-hover:translate-x-1 transition-transform">↓</span>
                    </motion.a>

                    <motion.h1 
                        className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.9] text-white mb-6 drop-shadow-sm"
                        initial={{ opacity: 0, y: 30 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8 }}
                    >
                        Cook with Passion.<br/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-orange-100">Save with Covered.</span>
                    </motion.h1>
                    
                    <motion.p 
                        className="max-w-xl text-lg md:text-2xl font-medium text-orange-50 mb-12 leading-relaxed"
                        initial={{ opacity: 0, y: 30 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8, delay: 0.2 }}
                    >
                         Join a community of food lovers. Turn your favorite creator recipes into instant shopping lists sent directly to your online cart.
                    </motion.p>

                    <motion.div 
                        initial={{ opacity: 0, y: 30 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="w-full flex flex-col items-center gap-4"
                    >
                        {platform.isNativeApp ? (
                            <div className="w-full flex flex-col items-center justify-center gap-4 mt-4 max-w-sm">
                                <Link href="/auth/login" className="w-full">
                                    <GreenButton>Log In</GreenButton>
                                </Link>
                                <Link href="/auth/signup" className="w-full">
                                    <GreenButton>Sign Up</GreenButton>
                                </Link>
                            </div>
                        ) : !platform.isDesktop ? (
                            <AppStoreButtons platform={platform} />
                        ) : (
                            <div className="flex flex-col sm:flex-row items-center gap-4">
                                <GreenButton 
                                    href="https://enjoycovered.com/auth/signup"
                                    icon={Zap}
                                    rightIcon={ArrowRight}
                                >
                                    Start Cooking Free
                                </GreenButton>
                                <Link href="/auth/login" className="text-white font-bold hover:underline mt-4 sm:mt-0 sm:ml-4">
                                    Already a member?
                                </Link>
                            </div>
                        )}
                    </motion.div>
                    
                </div>
            </motion.div>
        </motion.section>
    );
};

// --- Creator Community Section ---

const CreatorCommunitySection = () => {
    return (
        <section id="creators" className="relative z-10 py-24 overflow-hidden">
            <div className="max-w-7xl mx-auto px-6">
                <div className="grid md:grid-cols-2 gap-16 items-center">
                    
                    <motion.div 
                        initial={{ opacity: 0, x: -50 }} 
                        whileInView={{ opacity: 1, x: 0 }} 
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-full font-bold text-sm mb-6">
                            <ChefHat className="w-4 h-4" /> CREATOR ECONOMY
                        </div>
                        <h2 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6 leading-none">
                            From their creation<br/>
                            <span className="text-orange-500">to your table.</span>
                        </h2>
                        <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                            Follow your favorite food creators and chefs. See a recipe you love? With one click, we push the exact ingredients directly to your online cart.
                        </p>
                        
                        <ul className="space-y-4 mb-8">
                            {[
                                "Discover exclusive recipes from top Aussie creators.",
                                "Support creators directly while you shop.",
                                "One-tap integration with Woolworths & Coles."
                            ].map((item, i) => (
                                <li key={i} className="flex items-center gap-3 text-lg font-medium text-slate-700">
                                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                        <CheckCircle2 className="w-5 h-5" />
                                    </div>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </motion.div>

                    <div className="relative">
                         <div className="absolute inset-0 bg-gradient-to-tr from-orange-400/20 to-purple-500/20 blur-3xl rounded-full"></div>
                         <div className="relative grid grid-cols-2 gap-4">
                            <motion.div 
                                className="bg-white p-4 rounded-2xl shadow-xl border border-slate-100"
                                initial={{ y: 40, opacity: 0 }}
                                whileInView={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.2 }}
                            >
                                <div className="h-32 bg-slate-200 rounded-xl mb-3 overflow-hidden relative">
                                    <img src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80" alt="Bowl" className="object-cover w-full h-full" />
                                    <div className="absolute top-2 right-2 bg-white/90 p-1 rounded-full"><Heart className="w-3 h-3 text-red-500 fill-red-500" /></div>
                                </div>
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-6 h-6 rounded-full bg-orange-500"></div>
                                    <span className="text-xs font-bold text-slate-500">Chef Sarah</span>
                                </div>
                                <p className="font-bold text-slate-800 leading-tight mb-3">Healthy Green Bowl</p>
                                <button className="w-full py-2 bg-slate-900 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2">
                                    Add to Cart
                                </button>
                            </motion.div>

                            <motion.div 
                                className="bg-white p-4 rounded-2xl shadow-xl border border-slate-100 mt-12"
                                initial={{ y: 40, opacity: 0 }}
                                whileInView={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.4 }}
                            >
                                <div className="h-32 bg-slate-200 rounded-xl mb-3 overflow-hidden relative">
                                    <img src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=500&q=80" alt="Pizza" className="object-cover w-full h-full" />
                                     <div className="absolute top-2 right-2 bg-white/90 p-1 rounded-full"><Heart className="w-3 h-3 text-red-500 fill-red-500" /></div>
                                </div>
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-6 h-6 rounded-full bg-blue-500"></div>
                                    <span className="text-xs font-bold text-slate-500">Mike Cooks</span>
                                </div>
                                <p className="font-bold text-slate-800 leading-tight mb-3">Sourdough Pizza</p>
                                <button className="w-full py-2 bg-[#00ff9f] text-slate-900 text-xs font-bold rounded-lg flex items-center justify-center gap-2">
                                    <CheckCircle2 className="w-3 h-3" /> Added
                                </button>
                            </motion.div>
                         </div>
                    </div>
                </div>
            </div>
        </section>
    );
};


// --- Smart Tools Section ---

const ToolCard = ({ icon: Icon, title, desc, color }: any) => (
    <motion.div 
        className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100 hover:shadow-xl transition-shadow"
        whileHover={{ y: -5 }}
    >
        <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center mb-6`}>
            <Icon className="w-7 h-7 text-white" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 mb-3">{title}</h3>
        <p className="text-slate-600 leading-relaxed font-medium">{desc}</p>
    </motion.div>
);

const SmartToolsSection = () => {
    return (
        <section id="tools" className="py-24 bg-slate-50">
            <div className="max-w-7xl mx-auto px-6">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6">
                        Shopping tools that <br/>
                        <span className="text-[#00b871]">pay for themselves.</span>
                    </h2>
                    <p className="text-xl text-slate-600">
                        We don't just manage lists. We actively help you reduce your grocery bill every single week.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                    <ToolCard 
                        icon={TrendingUp} 
                        color="bg-blue-500"
                        title="Instant Comparison" 
                        desc="See the price at Coles vs Woolworths instantly. We highlight the cheapest option for your entire basket."
                    />
                    <ToolCard 
                        icon={Sparkles} 
                        color="bg-purple-500"
                        title="Smart Predictions" 
                        desc="We provide custom recommendations based on your past shops, so you never forget the essentials."
                    />
                    <ToolCard 
                        icon={History} 
                        color="bg-orange-500"
                        title="Price History" 
                        desc="We keep track of actual prices so you know if it's actually a 'down down' moment or just marketing."
                    />
                </div>
            </div>
        </section>
    );
};

// --- Pricing Section ---

const PricingSection = ({ platform }: { platform: any }) => {
    let displayPrice = "$3.99"; 
    if (platform.isNativeApp) {
        if (platform.isIOS) displayPrice = "$4.99";
        else if (platform.isAndroid) displayPrice = "$3.99";
    }

    return (
        <section id="pricing" className={`relative px-6 ${platform.isNativeApp ? 'py-16' : 'py-24'}`}>
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[80%] bg-gradient-to-b from-orange-100/50 to-transparent rounded-full blur-3xl -z-10"></div>

            <div className="max-w-4xl mx-auto text-center">
                <motion.div 
                    className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] p-8 md:p-16 border border-white shadow-2xl relative overflow-hidden"
                    initial={{ opacity: 0, y: 50 }} 
                    whileInView={{ opacity: 1, y: 0 }} 
                    transition={{ duration: 0.8 }} 
                    viewport={{ once: true }}
                >
                    <div className="absolute top-0 right-0 bg-[#2bff88] text-slate-900 font-bold px-6 py-2 rounded-bl-2xl">
                        14 Day Free Trial
                    </div>

                    <h2 className="text-3xl md:text-5xl font-black tracking-tighter mb-4 text-slate-900">
                        Unlock Everything
                    </h2>
                    <p className="text-lg text-slate-500 font-medium mb-8">Support creators & save money.</p>
                    
                    <div className="flex items-baseline justify-center gap-2 mb-10">
                        <span className="text-6xl md:text-7xl font-black text-slate-900 tracking-tighter">{displayPrice}</span>
                        <span className="text-xl text-slate-500 font-bold">/month</span>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 text-left max-w-lg mx-auto mb-10">
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /><span className="font-medium text-slate-700">Unlimited Creator Recipes</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /><span className="font-medium text-slate-700">Real-time Price Compare</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /><span className="font-medium text-slate-700">Create & Share Cookbooks</span></div>
                        <div className="flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /><span className="font-medium text-slate-700">Direct-to-Cart Integration</span></div>
                    </div>

                    <a href="https://enjoycovered.com/auth/signup">
                        <motion.button 
                            className="w-full md:w-auto bg-slate-900 text-white px-12 py-4 text-lg font-bold rounded-2xl shadow-xl shadow-slate-900/20 hover:shadow-slate-900/40" 
                            whileHover={{ scale: 1.02 }} 
                            whileTap={{ scale: 0.98 }}
                        >
                            Start Free Trial
                        </motion.button>
                    </a>
                    <p className="mt-4 text-sm text-slate-400">Cancel anytime. No lock-in contracts.</p>
                </motion.div>
            </div>
        </section>
    );
};


const CTASection = ({ platform }: { platform: any }) => {
    return (
        <section
            id="about"
            className={`relative px-6 text-center overflow-hidden ${platform.isNativeApp ? 'py-16' : 'py-32'}`}
        >
            <div className="absolute inset-0 bg-gradient-to-br from-[#ff332b] to-[#f1b341] z-0"></div>
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 z-0"></div>

            <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
                <motion.h2 
                    className="text-5xl md:text-7xl font-black tracking-tighter mb-8 text-white" 
                    initial={{ opacity: 0, scale: 0.9 }} 
                    whileInView={{ opacity: 1, scale: 1 }} 
                    viewport={{ once: true }}
                >
                    Let's get cooking.
                </motion.h2>
                <motion.p className="text-xl text-white/90 font-medium mb-10 max-w-2xl">
                    Join thousands of Aussies saving time and money while discovering their next favorite meal.
                </motion.p>
                
                <a href="https://enjoycovered.com/auth/login">
                    <motion.button 
                        className="bg-white text-orange-600 px-12 py-5 text-xl font-black rounded-full shadow-2xl shadow-orange-900/20 hover:bg-orange-50 transition-colors" 
                        whileHover={{ scale: 1.05 }} 
                        whileTap={{ scale: 0.95 }} 
                    >
                       Get Covered Now
                    </motion.button>
                </a>
                
                <motion.div className="mt-16 text-white/60" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }}>
                    <Link href="/privacy" className="text-sm hover:text-white transition-colors">Privacy Policy</Link>
                </motion.div>
            </div>
        </section>
    );
};