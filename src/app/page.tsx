"use client";
import React, { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView, animate, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

// --- Animation Variants ---

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

// ENHANCEMENT: Made itemVariants slightly more dynamic with scale and a refined ease
const itemVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1, 
    transition: { duration: 0.6, ease: [0.25, 1, 0.5, 1] } // Custom ease for a subtle overshoot
  },
};

const pulseVariants = {
  initial: { scale: 1 },
  animate: {
    scale: [1, 1.03, 1],
    transition: {
      repeat: Infinity,
      repeatType: "reverse",
      duration: 3,
      ease: "easeInOut",
    },
  },
};

// ENHANCEMENT: Made energeticPulseVariants a bit more energetic
const energeticPulseVariants = {
  initial: { scale: 1 },
  animate: {
    scale: [1, 1.08, 1, 1.04, 1], // Slightly larger pulse
    transition: {
      repeat: Infinity,
      repeatType: "loop",
      duration: 2.2, // Slightly faster
      ease: "easeInOut",
    },
  },
};

// --- Components ---

const GlassMorphCard = ({ children, className = "", hoverEffect = true }) => {
  return (
    <motion.div
      className={`bg-white/60 backdrop-blur-lg border border-white/20 shadow-xl rounded-2xl ${className}`}
      // ENHANCEMENT: More pronounced shadow and subtle border color change on hover
      whileHover={hoverEffect ? { 
        y: -10, // Increased lift
        boxShadow: "0px 20px 40px -10px rgba(0, 0, 0, 0.15), 0px 10px 20px -10px rgba(0, 230, 118, 0.6)", // More prominent green glow
        borderColor: "rgba(16, 185, 129, 0.4)", // Subtle emerald border highlight
        transition: { duration: 0.3, ease: "easeOut" } 
      } : {}}
    >
      {children}
    </motion.div>
  );
};

const Button = ({ onClick, children, primary = true, className = "", usePulse = false }) => {
  return (
    <motion.button
      onClick={onClick}
      className={`px-8 py-4 rounded-full font-bold text-lg shadow-lg transition-all duration-300 ${className} ${
        primary
          ? "bg-gradient-to-r from-emerald-400 to-green-400 text-white"
          : "bg-white/80 text-emerald-600 border border-emerald-200"
      }`}
      // ENHANCEMENT: Slightly stronger hover and quicker tap
      whileHover={{ 
        scale: 1.05, 
        boxShadow: primary ? "0 12px 30px -8px rgba(0, 230, 118, 0.5)" : "0 8px 20px -5px rgba(0, 0, 0, 0.15)"
      }}
      whileTap={{ scale: 0.97, transition: { duration: 0.15, ease: "easeOut" } }}
      variants={usePulse && primary ? energeticPulseVariants : undefined}
      initial={usePulse && primary ? "initial" : undefined}
      animate={usePulse && primary ? "animate" : undefined}
    >
      {children}
    </motion.button>
  );
};

const FloatingElement = ({ x = 0, y = 0, delay = 0, size = "md", color = "green" }) => {
  const sizeClasses = { sm: "w-16 h-16", md: "w-32 h-32", lg: "w-64 h-64", xl: "w-96 h-96", };
  const colorClasses = { 
    green: "bg-gradient-to-br from-emerald-300/20 to-green-200/10", 
    blue: "bg-gradient-to-br from-teal-300/20 to-cyan-200/10", 
    yellow: "bg-gradient-to-br from-yellow-300/20 to-amber-200/10", 
  };
  const baseX = typeof x === 'string' ? x : `${x}px`;
  const baseY = typeof y === 'string' ? y : `${y}px`;

  // ENHANCEMENT: More dynamic and varied animation for floating elements
  return (
    <motion.div
      className={`absolute rounded-full backdrop-blur-sm ${sizeClasses[size]} ${colorClasses[color]}`}
      initial={{ opacity: 0, x: baseX, y: baseY, rotate: Math.random() * 60 - 30 }} // Added random initial rotation
      animate={{
        opacity: [0.15, 0.6, 0.15], // Slightly adjusted opacity pulse
        scale: [1, 1.08, 1, 1.03, 1], // More varied scale
        x: [baseX, `calc(${baseX} + ${Math.random() * 30 - 15}px)`, baseX, `calc(${baseX} + ${Math.random() * -30 + 15}px)`, baseX], // More random x movement
        y: [baseY, `calc(${baseY} - ${Math.random() * 30 - 15}px)`, baseY, `calc(${baseY} + ${Math.random() * -30 + 15}px)`, baseY], // More random y movement
        rotate: [null, Math.random() * 20 - 10, null, Math.random() * -20 + 10, null] // More subtle continuous rotation
      }}
      transition={{ 
        duration: Math.random() * 10 + 18, // Slower, more varied duration for a "floatier" feel
        repeat: Infinity, 
        delay, 
        ease: "easeInOut" 
      }}
    />
  );
};

// ENHANCEMENT: Refined hero content transition for a smoother, bouncier feel
const heroContentVariants = {
  initial: { opacity: 0, y: 25, scale: 0.97 },
  animate: { 
    opacity: 1, y: 0, scale: 1, 
    transition: { duration: 0.65, ease: [0.25, 1, 0.5, 1], delay: 0.1 } 
  },
  exit: { 
    opacity: 0, y: -25, scale: 0.97, 
    transition: { duration: 0.45, ease: [0.5, 0, 0.75, 0] } 
  },
};


const FrontCoverPage = () => {
  const router = useRouter();
  const featuresRef = useRef(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: "-100px" });
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);
  const [currentHeroContentIndex, setCurrentHeroContentIndex] = useState(0);


  const floatingElements = [
    { x: "10%", y: "20%", delay: 0, size: "lg", color: "green" }, { x: "75%", y: "10%", delay: 2.5, size: "md", color: "blue" },
    { x: "15%", y: "75%", delay: 1.2, size: "xl", color: "green" }, { x: "85%", y: "65%", delay: 3.8, size: "sm", color: "yellow" },
    { x: "45%", y: "90%", delay: 2, size: "lg", color: "blue" },
    { x: "5%", y: "50%", delay: 4.5, size: "md", color: "yellow" }, // Added one more for variety
  ];

  const [heroSavedAmount, setHeroSavedAmount] = useState(0);
  const heroSavingsCardRef = useRef(null);
  const heroSavingsInView = useInView(heroSavingsCardRef, { once: true, margin: "-50px" });

  useEffect(() => {
    if (!heroSavingsInView) return;
  
    let timer: ReturnType<typeof setTimeout>;
  
    const scheduleNext = () => {
      const current = heroCardContents[currentHeroContentIndex];
      // Only set a timeout for non-video cards
      if (current.type !== 'video' && current.duration) {
        timer = setTimeout(() => {
          setCurrentHeroContentIndex(i => (i + 1) % heroCardContents.length);
        }, current.duration);
      }
    };
  
    scheduleNext();                 // Schedule based on the current index
    return () => clearTimeout(timer);
  }, [heroSavingsInView, currentHeroContentIndex]);


  useEffect(() => {
    if (heroSavingsInView) {
      const controls = animate(0, 347, { duration: 2.5, ease: "circOut", onUpdate: (value) => { setHeroSavedAmount(Math.round(value)); } }); // ENHANCEMENT: Changed ease
      return () => controls.stop();
    }
  }, [heroSavingsInView]);

  const heroCardContents = [
    {
      type: 'savings',
      id: 'savingsOverview',
      duration: 5000,
    },
    {
      type: 'video',
      id: 'promoVideo',
      src: '/videos/screenshot_sample2.mp4',
      alt: 'Promotional App Showcase',
      duration: null,
    },
    {
      type: 'image',
      id: 'promoImage',
      src: 'https://images.unsplash.com/...', 
      alt: 'Delicious Food Experience',
      duration: 8000,
    },
    {
      type: 'text',
      id: 'promoText',
      title: 'Unlock New Adventures!',
      description: 'Your savings can take you to amazing places. Start planning your next journey today.',
      duration: 6000,
    }
  ];


  const currentHeroItem = heroCardContents[currentHeroContentIndex];

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-green-50 overflow-hidden font-sans">
      {/* Hero Section */}
      <section className="relative flex min-h-screen overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          {floatingElements.map((el, i) => ( <FloatingElement key={i} x={el.x} y={el.y} delay={el.delay} size={el.size} color={el.color} /> ))}
        </div>

        <motion.div 
          className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center justify-between w-full pt-24 md:pt-0"
          style={{ opacity: heroOpacity, scale: heroScale }}
        >
          <motion.div className="md:w-1/2 flex flex-col items-start text-left space-y-8 mb-12 md:mb-0" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.5 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2, ease: "backOut" }} className="mb-4"> {/* ENHANCEMENT: Added ease */}
              <span className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800">Redefining Savings</span>
            </motion.div>
            <motion.h1 className="text-5xl md:text-7xl font-bold tracking-tight" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 0.2 }}>
              <span className="text-gray-800">Get</span>{" "}
              {/* ENHANCEMENT: Added subtle scale animation to "Covered" */}
              <motion.span
                className="inline-block" // Needed for transform
                animate={{ scale: [1, 1.015, 1] }}
                transition={{ duration: 3, repeat: Infinity, repeatType: "reverse", ease: "easeInOut", delay:1 }}
              >
                <motion.span 
                  className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-green-400" 
                  animate={{ backgroundPosition: ["0% 50%", "200% 50%", "0% 50%"] }} 
                  transition={{ duration: 7, repeat: Infinity, ease: "linear" }} 
                  style={{ backgroundSize: "200% 200%" }}
                >
                  Covered
                </motion.span>
              </motion.span>
            </motion.h1>
            <motion.p className="text-xl md:text-2xl text-gray-600 max-w-lg font-light" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.8, ease: "easeOut" }}>
              Your personalised <span className="font-medium text-emerald-600">grocery experience</span>.
            </motion.p>
            <motion.div className="flex flex-col sm:flex-row gap-4 mt-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.8, ease: "easeOut" }}>
              <Button onClick={() => router.push("")} usePulse={true}>Coming Soon</Button>
              <Button onClick={() => router.push("/demo")} primary={false}>Watch Demo</Button>
            </motion.div>
            <motion.div className="flex items-center space-x-6 mt-12" initial="hidden" animate="visible" variants={containerVariants} transition={{ delay: 1.6, duration: 0.8 }}>
              <motion.div className="flex -space-x-4" variants={itemVariants}>
                {[1, 2, 3, 4].map((i) => (
                  <motion.div 
                    key={i} 
                    className="w-12 h-12 rounded-full border-2 border-white bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-sm font-medium text-gray-600"
                    // ENHANCEMENT: Added subtle hover to avatars
                    whileHover={{ scale: 1.1, zIndex:1, boxShadow: "0 0 15px rgba(0,0,0,0.1)"}}
                    variants={itemVariants} // Staggered entry
                  >
                    {String.fromCharCode(64 + i)}
                  </motion.div> 
                ))}
              </motion.div>
              <motion.div variants={itemVariants}>
                <p className="text-sm text-gray-600">Trusted by <span className="font-semibold text-emerald-600">2,547+</span> people</p>
                <div className="flex mt-1">
                  {Array(5).fill(0).map((_, i) => (
                  <motion.svg 
                    key={i} 
                    className="w-4 h-4 text-yellow-400" 
                    fill="currentColor" 
                    viewBox="0 0 20 20"
                    initial={{ opacity:0, scale:0.5 }}
                    animate={{ opacity:1, scale:1 }}
                    transition={{ delay: 1.8 + i * 0.1, duration: 0.5, ease:"backOut" }} // ENHANCEMENT: Animated stars
                  >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
                  </motion.svg>))}
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
          
          <motion.div 
            className="md:w-1/2 md:pl-12"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.8 }}
          >
            <GlassMorphCard className="p-4 md:p-6 overflow-hidden relative" hoverEffect={false}> {/* Adjusted padding slightly */}
              <motion.div 
                className="bg-gradient-to-br from-emerald-500/30 to-green-400/20 rounded-xl p-1 sm:p-2 h-96 md:h-[500px] shadow-inner flex items-center justify-center"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.8, ease: "easeOut" }}
                ref={heroSavingsCardRef} 
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentHeroItem.id} 
                    variants={heroContentVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="w-full h-full flex flex-col items-center justify-center text-center bg-white/80 backdrop-blur-md rounded-lg shadow-lg border border-white/50 overflow-hidden"
                  >
                    {currentHeroItem.type === 'savings' && (
                      <div className="p-4 sm:p-6">
                        <motion.div 
                          className="text-4xl mb-4" // ENHANCEMENT: Larger emoji
                          animate={{ scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7], rotate: [0, 5, -5, 0]}} // ENHANCEMENT: Added rotate
                          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                        >✨</motion.div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">Savings Overview</h3>
                        <p className="text-gray-600 mb-4">You've saved <span className="font-semibold text-emerald-600">${heroSavedAmount}</span> this month</p>
                        <div className="flex justify-between items-center mb-2 text-sm sm:text-base">
                          <span className="text-gray-600">Target</span>
                          <span className="text-emerald-600 font-medium">$500</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-6"> {/* ENHANCEMENT: Slightly thicker bar */}
                          <motion.div 
                              className="bg-gradient-to-r from-emerald-500 to-green-400 h-2.5 rounded-full" 
                              initial={{ width: "0%" }}
                              animate={heroSavingsInView ? { width: `${(heroSavedAmount/500)*100}%` } : { width: "0%"}} // ENHANCEMENT: Dynamic width based on saved amount
                              transition={{ duration: 1.8, ease: "circOut", delay: (currentHeroItem.id === 'savingsOverview' ? 0.2 : 0) }} 
                          />
                        </div>
                        <div className="flex justify-between items-center text-xs sm:text-sm">
                          <span className="text-gray-500">Savings Goal: Weekend Getaway</span>
                          <span className="text-sm text-emerald-600 font-semibold">{Math.round((heroSavedAmount/500)*100)}%</span> {/* ENHANCEMENT: Dynamic percentage */}
                        </div>
                      </div>
                    )}
                    {currentHeroItem.type === 'image' && currentHeroItem.src && ( // Added check for src
                      <motion.img 
                        src={currentHeroItem.src} 
                        alt={currentHeroItem.alt || 'Promotional Image'} 
                        className="w-full h-full object-cover"
                        loading="lazy" // Added lazy loading
                      />
                    )}
                       {currentHeroItem.type === 'video' && currentHeroItem.src && (
                         <video
                           key={currentHeroItem.src}
                           className="w-full h-full object-cover"
                           autoPlay
                           muted
                           playsInline         // keep inline for mobile
                           onEnded={() =>
                             setCurrentHeroContentIndex(i => (i + 1) % heroCardContents.length)
                           }
                         >
                           <source src={currentHeroItem.src} type="video/mp4" />
                           Your browser does not support the video tag.
                         </video>
                       )}
                    {currentHeroItem.type === 'text' && (
                        <div className="p-6 sm:p-8 flex flex-col items-center justify-center h-full">
                             <motion.div 
                                className="text-5xl mb-4 text-emerald-500" // ENHANCEMENT: Larger emoji
                                initial={{ scale: 0, rotate: -45 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ delay: 0.2, type: 'spring', stiffness: 150, damping: 10 }} // ENHANCEMENT: Spring animation
                            >🎉</motion.div>
                            <h3 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">{currentHeroItem.title}</h3>
                            <p className="text-gray-600 md:text-lg">{currentHeroItem.description}</p>
                        </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </motion.div>
              
              <motion.div className="absolute bottom-6 left-6 md:bottom-8 md:left-8 px-4 py-2 bg-white/80 backdrop-blur-md rounded-lg shadow-sm border border-white/50" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 0.8, ease:"backOut" }}>
                <p className="text-xs font-medium text-emerald-800">First month free • No credit card required</p>
              </motion.div>
            </GlassMorphCard>
          </motion.div>
        </motion.div>
      </section>


      {/* Features Section */}
      <section
        ref={featuresRef}
        className="py-24 relative overflow-hidden bg-gradient-to-b from-emerald-50 to-white"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div 
            className="text-center mb-16 max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 30 }}
            animate={featuresInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.span 
              className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={featuresInView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.8, delay: 0.2, ease: "backOut" }}
            >
              Smarter Savings
            </motion.span>
            <motion.h2
              className="text-4xl md:text-5xl font-bold mb-6 text-gray-800"
              initial={{ opacity: 0, y: 10 }}
              animate={featuresInView ? { opacity: 1, y:0 } : {}}
              transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
            >
              All your<span className="text-emerald-500"> groceries</span> covered
            </motion.h2>
            <motion.p
              className="text-xl text-gray-600"
              initial={{ opacity: 0, y:10 }}
              animate={featuresInView ? { opacity: 1, y:0 } : {}}
              transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
            >
              Join thousands who are not only saving money, but using those savings to reward themselves.
            </motion.p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            animate={featuresInView ? "visible" : "hidden"}
          >
            {[
              { title: "Unified Store Access", description: "Browse Woolworths & Coles side-by-side—no more app-switching or missed deals.", icon: "🛒", stat: "All in one place", delay: 0, },
              { title: "Next-Shop Predictions", description: "Your purchase history powers a list of what you’ll need next—so you never run out.", icon: "🔮", stat: "Save 20% weekly", delay: 0.15, }, // Adjusted delay
              { title: "Treat-Yourself Rewards", description: "Every dollar saved goes toward exclusive experiences, vouchers, or local treats.", icon: "🎁", stat: "Earn as you shop", delay: 0.3, }, // Adjusted delay
            ].map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                // transition={{ delay: feature.delay }} // Delay is now handled by staggerChildren in itemVariants
              >
                <GlassMorphCard className="p-8 h-full flex flex-col">
                  <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-green-300/10 inline-block self-start"> {/* Added self-start */}
                    <motion.span 
                      className="text-4xl block" // Added block for transform origin
                      // ENHANCEMENT: More playful icon hover animation
                      whileHover={{ 
                        scale: 1.35, 
                        rotate: feature.icon === "🔮" ? [0, -10, 10, -5, 5, 0] : [0, 12, -8, 0], 
                        y: -8 
                      }}
                      transition={{ type: "spring", stiffness: 200, damping: 7 }}
                    >
                      {feature.icon}
                    </motion.span>
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-gray-800 group-hover:text-emerald-500 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 mb-6 flex-grow">{feature.description}</p>
                  <div className="mt-auto">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800">
                      {feature.stat}
                    </span>
                  </div>
                </GlassMorphCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-24 bg-gradient-to-br from-white to-emerald-50 relative overflow-hidden">
        <FloatingElement x="5%" y="15%" delay={0.5} size="xl" color="green" /> {/* Adjusted positions/delays */}
        <FloatingElement x="85%" y="70%" delay={2} size="lg" color="blue" />
        
        <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
          <motion.div 
            className="text-center mb-16 max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.span 
              className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-4"
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2, ease: "backOut" }}
            >
              Real Stories
            </motion.span>
            <motion.h2
              className="text-4xl md:text-5xl font-bold mb-6 text-gray-800"
              initial={{ opacity: 0, y:10 }}
              whileInView={{ opacity: 1, y:0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
            >
              Real Stories of <span className="text-emerald-500">Covered</span>
            </motion.h2>
            <motion.p
              className="text-xl text-gray-600"
              initial={{ opacity: 0, y:10 }}
              whileInView={{ opacity: 1, y:0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
            >
              See how customers are turning everyday shops into extraordinary experiences.
            </motion.p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
          >
            {[
              { quote: "Covered completely changed how I shop—now I never forget the essentials, and I’ve even saved up for a weekend getaway!", author: "Alex, Sydney", rating: 5, image: "👩‍🦰", },
              { quote: "With both stores in one app, I’m saving 30 minutes and a bundle. Plus, our family’s zoo day was on Covered rewards!", author: "Jamie, Melbourne", rating: 5, image: "👨‍🦱", },
              { quote: "Their meal suggestions are spot-on. I’ve tried new dishes, cut costs, and treated friends to dinner—all thanks to Covered.", author: "Morgan, Adelaide", rating: 5, image: "👩", },            
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                // transition={{ delay: index * 0.15 }} // Stagger handled by container
              >
                <GlassMorphCard className="p-8 relative overflow-hidden h-full flex flex-col">
                  {/* ENHANCEMENT: More dynamic quote mark animation */}
                  <motion.div 
                    className="absolute -top-8 -right-8 text-9xl opacity-5 text-emerald-500 origin-center" // Adjusted position & origin
                    initial={{ scale: 0.3, opacity: 0, rotate: -45 }}
                    whileInView={{ scale: 1, opacity: 0.05, rotate: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.9, delay: index * 0.1 + 0.2, ease: [0.16, 1, 0.3, 1] }} // Custom ease for impact
                  >
                    "
                  </motion.div>
                  <div className="flex mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <motion.svg 
                        key={i} className="w-5 h-5 text-yellow-400" 
                        fill="currentColor" viewBox="0 0 20 20"
                        initial={{ opacity:0, scale:0.5, y:5 }}
                        animate={{ opacity:1, scale:1, y:0 }}
                        transition={{ delay: 0.3 + index * 0.1 + i * 0.05, duration: 0.5, ease:"backOut" }} // Staggered star animation
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
                      </motion.svg>
                    ))}
                  </div>
                  <p className="text-lg text-gray-700 relative z-10 mb-6 flex-grow">
                    "{testimonial.quote}"
                  </p>
                  <div className="mt-auto flex items-center">
                    <motion.div 
                      className="mr-3 bg-gradient-to-br from-emerald-400/30 to-green-300/20 w-11 h-11 rounded-full flex items-center justify-center text-xl" // Slightly larger
                      whileHover={{ scale: 1.2, rotate: 5 }} // Added rotate
                      transition={{ type: "spring", stiffness: 300, damping:10 }}
                    >
                      {testimonial.image}
                    </motion.div>
                    <p className="font-medium text-emerald-700">
                      {testimonial.author}
                    </p>
                  </div>
                </GlassMorphCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Call To Action Section */}
      <section className="py-24 bg-gradient-to-br from-emerald-50 to-emerald-100 relative overflow-hidden">
        <FloatingElement x="8%" y="25%" delay={0.2} size="lg" color="green" />
        <FloatingElement x="88%" y="15%" delay={2.2} size="xl" color="blue" />
        <FloatingElement x="65%" y="75%" delay={1.2} size="md" color="yellow" />
        
        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <motion.div
            className="bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-10 md:p-12 overflow-hidden relative" // ENHANCEMENT: Increased shadow
            initial={{ opacity: 0, y: 50, scale:0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} // ENHANCEMENT: Custom ease
          >
            <motion.div 
              className="text-center max-w-3xl mx-auto relative z-10"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
            >
              <motion.span 
                className="px-4 py-1.5 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-6 shadow-md" // ENHANCEMENT: Added shadow
                variants={itemVariants}
                // ENHANCEMENT: More playful badge animation
                animate={{
                  scale: [1, 1.12, 1, 1.08, 1],
                  rotate: [0, 2.5, -2.5, 2.5, 0],
                  y: [0, -4, 0, -2, 0],
                  transition: { duration: 3, repeat: Infinity, delay: 0.8, ease: "easeInOut" }
                }}
              >
                Limited Time Offer
              </motion.span>
              
              <motion.h2
                className="text-4xl md:text-6xl font-bold mb-6 text-gray-800"
                variants={itemVariants}
              >
                Ready to<span className="text-emerald-500"> grow</span> with Covered?
              </motion.h2>

              <motion.p
                className="text-xl text-gray-600 mb-12"
                variants={itemVariants}
              >
                Join over <span className="font-semibold text-emerald-600">2,547+ users</span> who are unlocking experiences with every grocery saving. Your savings today create the moments of tomorrow.
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row gap-5 justify-center items-center"
                variants={itemVariants}
              >
                <Button 
                  onClick={() => router.push("/dashboard")}
                  className="px-10 py-5 text-xl" // Already a good size
                  usePulse={true} 
                >
                  Begin Your Journey
                </Button>
                
                <p className="text-gray-500">
                  No credit card required • Cancel anytime
                </p>
              </motion.div>
              
              <motion.div
                className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-4" // Adjusted gap
                variants={itemVariants}
              >
                {["Trusted by 2500+ users", "4.9/5 App Store Rating", "Featured in TechCrunch"].map((text, i) => (
                  <motion.div 
                    key={i} 
                    className="flex items-center text-sm text-gray-500"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.15, ease: "easeOut" }} // Staggered entry
                  >
                    <svg className="w-5 h-5 mr-2 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                    </svg>
                    {text}
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-6 md:mb-0">
              <h3 className="text-xl font-bold text-gray-800">Covered</h3>
              <p className="text-gray-500">
                Transform your savings into experiences
              </p>
            </div>
            <div className="flex flex-col space-y-6 sm:space-y-0 sm:flex-row sm:space-x-8 md:space-x-12"> {/* Responsive spacing */}
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Product</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Features</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Pricing</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Testimonials</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">How it works</motion.li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Company</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">About us</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Careers</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Press</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Contact</motion.li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Legal</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Privacy Policy</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Terms of Service</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)", x: 3 }} className="cursor-pointer transition-colors duration-200">Cookies</motion.li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500 mb-4 md:mb-0">© {new Date().getFullYear()} Covered, Inc. All rights reserved.</p> {/* Dynamic year */}
            <div className="flex space-x-6">
              {/* ENHANCEMENT: Added transition to social icon hover */}
              <motion.a href="#" aria-label="Twitter" whileHover={{ scale: 1.25, color: "rgb(16 185 129)" }} transition={{ type:"spring", stiffness:300}} className="w-5 h-5 text-gray-500 cursor-pointer"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M22 5.5a8.5 8.5 0 01-2.8.8 4.3 4.3 0 001.9-2.4c-.9.5-1.8.9-2.9 1.1a4.3 4.3 0 00-7.3 3.9 12.3 12.3 0 01-8.9-4.5 4.3 4.3 0 001.3 5.7 4.2 4.2 0 01-1.9-.5v.1a4.3 4.3 0 003.4 4.2 4.3 4.3 0 01-1.9.1 4.3 4.3 0 004 3 8.5 8.5 0 01-5.3 1.8c-.3 0-.7 0-1-.1a12.1 12.1 0 006.5 1.9c7.8 0 12.1-6.5 12.1-12.1 0-.2 0-.4 0-.5a8.6 8.6 0 002.1-2.2z"></path></svg></motion.a>
              <motion.a href="#" aria-label="Facebook" whileHover={{ scale: 1.25, color: "rgb(16 185 129)" }} transition={{ type:"spring", stiffness:300}} className="w-5 h-5 text-gray-500 cursor-pointer"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.2a9.8 9.8 0 00-3.1 19V14h-2v-2h2v-1.5c0-2 1.2-3 3-3 .8 0 1.6.1 1.6.1v1.8h-.9c-.9 0-1.2.5-1.2 1.1V12h2l-.3 2h-1.7v7.2A9.8 9.8 0 0012 2.2z"></path></svg></motion.a>
              <motion.a href="#" aria-label="LinkedIn" whileHover={{ scale: 1.25, color: "rgb(16 185 129)" }} transition={{ type:"spring", stiffness:300}} className="w-5 h-5 text-gray-500 cursor-pointer"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v15H2V9z"></path><circle cx="4" cy="4" r="2"></circle></svg></motion.a>
              <motion.a href="#" aria-label="Instagram" whileHover={{ scale: 1.25, color: "rgb(16 185 129)" }} transition={{ type:"spring", stiffness:300}} className="w-5 h-5 text-gray-500 cursor-pointer"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"></path></svg></motion.a> {/* Placeholder icon, consider replacing with actual Instagram icon SVG */}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FrontCoverPage;
