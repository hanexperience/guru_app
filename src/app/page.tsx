"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
    motion,
    useScroll,
    useTransform,
    AnimatePresence,
    useInView,
} from "framer-motion";
import {
    ShoppingCart,
    Zap,
    Target,
    Gift,
    TrendingDown,
    Smartphone,
    ArrowRight,
    Leaf,
    Lock,
    Rocket,
} from "lucide-react";

// Custom hook for feature cycling with smooth transitions
const useFeatureCycle = (featureCount: number, intervalTime: number) => {
    const [activeIndex, setActiveIndex] = useState(0);
    useEffect(() => {
        const interval = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % featureCount);
        }, intervalTime);
        return () => clearInterval(interval);
    }, [featureCount, intervalTime]);
    return [activeIndex, setActiveIndex] as const;
};

// Sticky Header Component
const Header = ({ isVisible }: { isVisible: boolean }) => {
    return (
        <motion.header
            className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/50 shadow-sm"
            initial={{ y: -100, opacity: 0 }}
            animate={isVisible ? { y: 0, opacity: 1 } : { y: -100, opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                       <div className="p-2 rounded-lg bg-gradient-to-r from-[#00ff9f] to-[#3effb6]">
                            <ShoppingCart className="w-6 h-6 text-slate-900" />
                        </div>
                        <span className="font-bold text-xl text-slate-800">Covered</span>
                    </div>

                    {/* Nav Links */}
                    <div className="hidden md:flex gap-10 text-slate-700 font-medium">
                        <a href="#" className="hover:text-[#00ff9f] transition-colors">Features</a>
                        <a href="#" className="hover:text-[#00ff9f] transition-colors">Pricing</a>
                        <a href="#" className="hover:text-[#00ff9f] transition-colors">About</a>
                    </div>

                    {/* CTA Button */}
                    <div>
                        <a href="https://enjoycovered.com/auth/signup">
                            <motion.button
                                className="px-6 py-3 text-md font-bold text-slate-900 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] rounded-xl shadow-lg hover:shadow-[#00ff9f]/40"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                Free Trial (no card required)
                            </motion.button>
                        </a>
                    </div>
                </div>
            </div>
        </motion.header>
    );
};

// InfoCard with aspect-square for a uniform grid
const InfoCard = ({
    title,
    description,
    imageUrl,
    index = 0,
}: {
    title: string;
    description: string;
    imageUrl: string;
    index?: number;
}) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, amount: 0.3 });

    return (
        <motion.div
            ref={ref}
            className="relative rounded-3xl shadow-xl overflow-hidden group aspect-square"
            initial={{ opacity: 0, y: 50 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: index * 0.1 }}
        >
            <img
                src={imageUrl}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
                onError={(e) => { 
                    (e.target as HTMLImageElement).onerror = null; 
                    (e.target as HTMLImageElement).src = 'https://placehold.co/800x800/f3f4f6/374151?text=Image+Not+Found'; 
                }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-transparent" />
            <div className="relative z-10 flex flex-col justify-end h-full p-8 md:p-12 text-white">
                <h3 className="text-3xl md:text-4xl font-bold text-white mb-4" style={{textShadow: '0 2px 4px rgba(0,0,0,0.5)'}}>{title}</h3>
                <p className="text-lg text-slate-200 leading-relaxed" style={{textShadow: '0 1px 3px rgba(0,0,0,0.5)'}}>{description}</p>
            </div>
        </motion.div>
    );
};


export default function Home() {
    const heroRef = useRef<HTMLElement>(null);
    const [showNav, setShowNav] = useState(false);
    const { scrollYProgress } = useScroll();

    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 100) {
                setShowNav(true);
            } else {
                setShowNav(false);
            }
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const heroBackgroundImages = useMemo(
        () => [
            "images/landingimage.png",
            "images/landingimage2.png",
            "images/landingimage3.png",
            "images/landingimage4.png",
        ],
        [],
    );
    

    const [activeBgIndex, setActiveBgIndex] = useFeatureCycle(heroBackgroundImages.length, 5000);

    // Data for the new info cards - simplified classNames
    const infoFeatures = useMemo(
        () => [
            {
                title: "Unified Store Access",
                description: "Browse Woolworths & Coles side-by-side—no more app-switching or missed deals.",
                imageUrl: "images/screenshots/store.png",
            },
            {
                title: "Next-Shop Predictions",
                description: "Our AI powers a list of what you'll need next, so you never run out.",
                imageUrl: "images/screenshots/dash.png",
            },
            {
                title: "Treat-Yourself Rewards",
                description: "Every dollar saved goes toward exclusive experiences, vouchers, or local treats.",
                imageUrl: "images/screenshots/rewards.png",
            },
             {
                title: "Instant Price Comparison",
                description: "Compare prices between Coles and Woolworths instantly to find the best deals.",
                imageUrl: "images/screenshots/compare.png",
            },
        ],
        [],
    );

    // Transform values for parallax effects
    const textY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);


    return (
        <div className="min-h-screen bg-gray-50 text-slate-800 font-sans overflow-x-hidden relative">
            <Header isVisible={showNav} />

            {/* Hero Section */}
            <motion.section
                ref={heroRef}
                className="relative h-screen min-h-[800px]"
            >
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
                
                <div className="relative z-20 max-w-7xl mx-auto h-full flex items-center text-left px-6">
                    <div className="max-w-2xl">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8 }}
                            className="mb-8"
                        >
                            <h1 className="font-bold text-white/80 text-lg">Covered</h1>
                        </motion.div>

                        <motion.h1
                            className="text-6xl md:text-8xl lg:text-9xl xl:text-[10rem] font-black tracking-tighter mb-8 leading-none text-white"
                            style={{ y: textY }}
                        >
                            <motion.div
                                initial={{ opacity: 0, rotateX: 90 }}
                                animate={{ opacity: 1, rotateX: 0 }}
                                transition={{ duration: 1, delay: 0.2 }}
                            >
                                <span className="text-white block">
                                    Get&nbsp;
                                </span>
                                <span style={{color: '#00ff9f'}} className="block">
                                    Covered
                                </span>
                            </motion.div>
                        </motion.h1>

                        <motion.p
                            className="max-w-xl text-xl md:text-2xl lg:text-3xl text-slate-200 mb-12 leading-relaxed font-light"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.4 }}
                        >
                            A{" "}
                            <span className="font-semibold text-[#00ff9f]">
                                smarter grocery experience
                            </span>{" "}
                            that saves you money, reduces waste, and unlocks
                            exclusive rewards. All in one fresh platform.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.6 }}
                        >
                            <a href="https://enjoycovered.com/auth/signup">
                                <motion.button
                                    className="group relative inline-flex items-center justify-center px-12 py-5 text-xl font-bold text-slate-900 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] rounded-2xl shadow-2xl shadow-[#00ff9f]/30 hover:shadow-[#00ff9f]/50"
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <span className="relative flex items-center gap-4">
                                        <Zap className="w-6 h-6" />
                                        Sign Up for Early Access
                                        <motion.div
                                            animate={{ x: [0, 5, 0] }}
                                            transition={{
                                                duration: 1.5,
                                                repeat: Infinity,
                                            }}
                                        >
                                            <ArrowRight className="w-6 h-6" />
                                        </motion.div>
                                    </span>
                                </motion.button>
                            </a>
                        </motion.div>
                    </div>
                </div>
            </motion.section>

            {/* NEW Features Section */}
            <section className="relative z-10 max-w-7xl mx-auto px-6 py-24">
                 <div className="text-center mb-20">
                    <motion.h2
                        className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter mb-8 leading-tight"
                        initial={{ opacity: 0, y: 50 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        viewport={{ once: true }}
                    >
                        <span style={{color: "#00ff9f"}}>Shopping&nbsp;</span>
                        <span className="text-slate-700">Made Simple</span>
                    </motion.h2>
                    <motion.p
                        className="text-xl md:text-2xl text-slate-600 max-w-3xl mx-auto leading-relaxed"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        viewport={{ once: true }}
                    >
                        Discover how Covered transforms your grocery routine
                        with powerful, easy-to-use tools.
                    </motion.p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {infoFeatures.map((feature, index) => (
                        <InfoCard
                            key={feature.title}
                            title={feature.title}
                            description={feature.description}
                            imageUrl={feature.imageUrl}
                            index={index}
                        />
                    ))}
                </div>
            </section>

            {/* Bottom CTA Section */}
            <section className="relative py-24 px-6 text-center bg-gray-50">
                <div className="max-w-4xl mx-auto">
                    <motion.div
                        className="bg-white rounded-3xl p-12 md:p-16 border border-slate-200/50 shadow-xl"
                        initial={{ opacity: 0, y: 50 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        viewport={{ once: true }}
                    >
                        <motion.h2
                            className="text-4xl md:text-6xl font-black tracking-tighter mb-6"
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                            viewport={{ once: true }}
                        >
                            <span className="text-slate-700">Ready to Get</span>
                            <span style={{color: "#00ff9f"}}> Covered?</span>
                        </motion.h2>
                        <motion.p
                            className="text-xl text-slate-600 mb-8 leading-relaxed"
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.4 }}
                            viewport={{ once: true }}
                        >
                            Join thousands who are already saving money and time
                            with our smart grocery platform.
                        </motion.p>
                        <a href="https://enjoycovered.com/auth/signup">
                            <motion.button
                                className="bg-gradient-to-r from-[#00ff9f] to-[#3effb6] px-12 py-5 text-xl font-bold text-slate-900 rounded-2xl shadow-2xl shadow-[#00ff9f]/30 hover:shadow-[#00ff9f]/50 group"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8, delay: 0.6 }}
                                viewport={{ once: true }}
                            >
                                <span className="flex items-center gap-4">
                                    <Rocket className="w-6 h-6" />
                                    Early Access Now
                                    <motion.div
                                        animate={{ x: [0, 5, 0] }}
                                        transition={{
                                            duration: 1.5,
                                            repeat: Infinity,
                                        }}
                                    >
                                        <ArrowRight className="w-6 h-6" />
                                    </motion.div>
                                </span>
                            </motion.button>
                        </a>
                    </motion.div>
                </div>
            </section>
        </div>
    );
}
