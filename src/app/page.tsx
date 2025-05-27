"use client";
import React, { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView, animate, AnimatePresence } from "framer-motion"; // MODIFIED: Added AnimatePresence
import { useRouter } from "next/navigation";

// ... (keep existing variants: containerVariants, itemVariants, pulseVariants, energeticPulseVariants) ...
const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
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

const energeticPulseVariants = {
  initial: { scale: 1 },
  animate: {
    scale: [1, 1.05, 1, 1.02, 1],
    transition: {
      repeat: Infinity,
      repeatType: "loop",
      duration: 2.5,
      ease: "easeInOut",
    },
  },
};


const GlassMorphCard = ({ children, className = "", hoverEffect = true }) => {
  return (
    <motion.div
      className={`bg-white/60 backdrop-blur-lg border border-white/20 shadow-xl rounded-2xl ${className}`}
      whileHover={hoverEffect ? { 
        y: -8, 
        boxShadow: "0px 15px 30px -5px rgba(0, 0, 0, 0.1), 0px 8px 15px -8px rgba(0, 230, 118, 0.4)",
        transition: { duration: 0.25, ease: "easeOut" } 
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
      whileHover={{ scale: 1.03, boxShadow: "0 10px 25px -5px rgba(0, 230, 118, 0.4)" }}
      whileTap={{ scale: 0.98 }}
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
  const colorClasses = { green: "bg-gradient-to-br from-emerald-300/20 to-green-200/10", blue: "bg-gradient-to-br from-teal-300/20 to-cyan-200/10", yellow: "bg-gradient-to-br from-yellow-300/20 to-amber-200/10", };
  const baseX = typeof x === 'string' ? x : `${x}px`;
  const baseY = typeof y === 'string' ? y : `${y}px`;

  return (
    <motion.div
      className={`absolute rounded-full backdrop-blur-sm ${sizeClasses[size]} ${colorClasses[color]}`}
      initial={{ opacity: 0, x: baseX, y: baseY }}
      animate={{
        opacity: [0.3, 0.6, 0.3], scale: [1, 1.05, 1],
        x: [baseX, `calc(${baseX} + 20px)`, baseX, `calc(${baseX} - 20px)`, baseX],
        y: [baseY, `calc(${baseY} - 20px)`, baseY, `calc(${baseY} + 20px)`, baseY],
        rotate: [0, Math.random() > 0.5 ? 8 : -8, 0]
      }}
      transition={{ duration: Math.random() * 7 + 12, repeat: Infinity, delay, ease: "easeInOut" }}
    />
  );
};

// NEW: Variants for hero card content transitions
const heroContentVariants = {
  initial: { opacity: 0, y: 20, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: "easeInOut" } },
  exit: { opacity: 0, y: -20, scale: 0.98, transition: { duration: 0.3, ease: "easeInOut" } },
};


const FrontCoverPage = () => {
  const router = useRouter();
  const featuresRef = useRef(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: "-100px" });
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  const floatingElements = [
    { x: "10%", y: "20%", delay: 0, size: "lg", color: "green" }, { x: "70%", y: "15%", delay: 2, size: "md", color: "blue" },
    { x: "15%", y: "70%", delay: 1, size: "xl", color: "green" }, { x: "80%", y: "60%", delay: 3, size: "sm", color: "yellow" },
    { x: "40%", y: "85%", delay: 2.5, size: "lg", color: "blue" },
  ];

  const [heroSavedAmount, setHeroSavedAmount] = useState(0);
  const heroSavingsCardRef = useRef(null); // This ref is on the green gradient background
  const heroSavingsInView = useInView(heroSavingsCardRef, { once: true, margin: "-50px" });

  useEffect(() => {
    if (heroSavingsInView) {
      const controls = animate(0, 347, { duration: 2, ease: "easeOut", onUpdate: (value) => { setHeroSavedAmount(Math.round(value)); } });
      return () => controls.stop();
    }
  }, [heroSavingsInView]);

  // NEW: Define content for the hero card
  const heroCardContents = [
    { type: 'savings', id: 'savingsOverview' },
    { type: 'image', id: 'promoImage', src: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Zm9vZHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=500&q=60', alt: 'Delicious Food Experience' },
    { type: 'video', id: 'promoVideo', src: 'https://cdn.pixabay.com/video/2023/09/10/178630-863009611_large.mp4', alt: 'Travel Getaway Video' },
    { type: 'text', id: 'promoText', title: 'Unlock New Adventures!', description: 'Your savings can take you to amazing places. Start planning your next journey today.'}
  ];

  const [currentHeroContentIndex, setCurrentHeroContentIndex] = useState(0);

  // NEW: Effect to cycle through hero card content
  useEffect(() => {
    if (!heroSavingsInView) return; // Start cycling only when the card is generally in view

    const intervalId = setInterval(() => {
      setCurrentHeroContentIndex((prevIndex) => (prevIndex + 1) % heroCardContents.length);
    }, 7000); // Change content every 7 seconds

    return () => clearInterval(intervalId);
  }, [heroSavingsInView, heroCardContents.length]);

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
          {/* Left content area - no changes here, kept for brevity */}
          <motion.div className="md:w-1/2 flex flex-col items-start text-left space-y-8 mb-12 md:mb-0" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.5 }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="mb-4">
              <span className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800">Redefining Savings</span>
            </motion.div>
            <motion.h1 className="text-5xl md:text-7xl font-bold tracking-tight" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 0.2 }}>
              <span className="text-gray-800">Get</span>{" "}
              <motion.span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-green-400" animate={{ backgroundPosition: ["0% 50%", "200% 50%", "0% 50%"] }} transition={{ duration: 7, repeat: Infinity, ease: "linear" }} style={{ backgroundSize: "200% 200%" }}>
                Covered
              </motion.span>
            </motion.h1>
            <motion.p className="text-xl md:text-2xl text-gray-600 max-w-lg font-light" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.8 }}>
              Save money <span className="font-medium text-emerald-600">to enrich</span> that enrich your life.
            </motion.p>
            <motion.div className="flex flex-col sm:flex-row gap-4 mt-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.8 }}>
              <Button onClick={() => router.push("")} usePulse={true}>Coming Soon</Button>
              <Button onClick={() => router.push("/demo")} primary={false}>Watch Demo</Button>
            </motion.div>
            <motion.div className="flex items-center space-x-6 mt-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 0.8 }}>
              <div className="flex -space-x-4">
                {[1, 2, 3, 4].map((i) => (<div key={i} className="w-12 h-12 rounded-full border-2 border-white bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-sm font-medium text-gray-600">{String.fromCharCode(64 + i)}</div> ))}
              </div>
              <div>
                <p className="text-sm text-gray-600">Trusted by <span className="font-semibold text-emerald-600">2,547+</span> people</p>
                <div className="flex mt-1">
                  {Array(5).fill(0).map((_, i) => (<svg key={i} className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>))}
                </div>
              </div>
            </motion.div>
          </motion.div>
          
          {/* Right image/device mockup area */}
          <motion.div 
            className="md:w-1/2 md:pl-12"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.8 }}
          >
            <GlassMorphCard className="p-4 md:p-8 overflow-hidden relative" hoverEffect={false}>
              {/* This is the green gradient background - its animation is preserved */}
              <motion.div 
                className="bg-gradient-to-br from-emerald-500/30 to-green-400/20 rounded-xl p-1 sm:p-2 h-96 md:h-[500px] shadow-inner flex items-center justify-center" // MODIFIED: slightly reduced padding for content fit
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.8 }}
                ref={heroSavingsCardRef} 
              >
                {/* MODIFIED: AnimatePresence for cycling content */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentHeroItem.id} // Key is crucial for AnimatePresence
                    variants={heroContentVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="w-full h-full flex flex-col items-center justify-center text-center bg-white/80 backdrop-blur-md rounded-lg shadow-lg border border-white/50 overflow-hidden" // MODIFIED: Ensure content fits and styles are consistent
                  >
                    {currentHeroItem.type === 'savings' && (
                      <div className="p-4 sm:p-6"> {/* Added padding here for savings content */}
                        <motion.div 
                          className="text-3xl mb-4"
                          animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7]}}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                        >✨</motion.div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">Savings Overview</h3>
                        <p className="text-gray-600 mb-4">You've saved <span className="font-semibold text-emerald-600">${heroSavedAmount}</span> this month</p>
                        <div className="flex justify-between items-center mb-2 text-sm sm:text-base">
                          <span className="text-gray-600">Target</span>
                          <span className="text-emerald-600 font-medium">$500</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
                          <motion.div 
                              className="bg-gradient-to-r from-emerald-500 to-green-400 h-2 rounded-full" 
                              initial={{ width: "0%" }}
                              animate={heroSavingsInView ? { width: "70%" } : { width: "0%"}}
                              transition={{ duration: 1.5, ease: "easeOut", delay: (currentHeroItem.id === 'savingsOverview' ? 0.2 : 0) }} // Delay progress bar if it's the first item
                          />
                        </div>
                        <div className="flex justify-between items-center text-xs sm:text-sm">
                          <span className="text-gray-500">Savings Goal: Weekend Getaway</span>
                          <span className="text-sm text-emerald-600 font-semibold">70%</span>
                        </div>
                      </div>
                    )}
                    {currentHeroItem.type === 'image' && (
                      <motion.img 
                        src={currentHeroItem.src} 
                        alt={currentHeroItem.alt || 'Promotional Image'} 
                        className="w-full h-full object-cover" // object-cover to fill the space
                      />
                    )}
                    {currentHeroItem.type === 'video' && (
                      <video
                        key={currentHeroItem.src} // Add key to re-trigger video load if src changes to a new video
                        className="w-full h-full object-cover"
                        autoPlay
                        muted
                        loop
                        playsInline // Important for iOS
                      >
                        <source src={currentHeroItem.src} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    )}
                    {currentHeroItem.type === 'text' && (
                        <div className="p-6 sm:p-8 flex flex-col items-center justify-center h-full">
                             <motion.div 
                                className="text-4xl mb-4 text-emerald-500"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2, type: 'spring' }}
                            >🎉</motion.div>
                            <h3 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">{currentHeroItem.title}</h3>
                            <p className="text-gray-600 md:text-lg">{currentHeroItem.description}</p>
                        </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </motion.div>
              
              {/* Stats overlay - no changes here */}
              <motion.div className="absolute bottom-6 left-6 md:bottom-8 md:left-8 px-4 py-2 bg-white/80 backdrop-blur-md rounded-lg shadow-sm border border-white/50" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 0.8 }}>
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
            transition={{ duration: 0.8 }}
          >
            <motion.span 
              className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={featuresInView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              Smarter Savings
            </motion.span>
            <motion.h2
              className="text-4xl md:text-5xl font-bold mb-6 text-gray-800"
              initial={{ opacity: 0 }}
              animate={featuresInView ? { opacity: 1 } : {}}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              Unlock the <span className="text-emerald-500">Experiences</span> You Deserve
            </motion.h2>
            <motion.p
              className="text-xl text-gray-600"
              initial={{ opacity: 0 }}
              animate={featuresInView ? { opacity: 1 } : {}}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              Join thousands who are not only saving money, but using those savings to create life-changing experiences.
            </motion.p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            animate={featuresInView ? "visible" : "hidden"}
          >
            {[
              { title: "Smart Receipt Analysis", description: "Our AI extracts and organizes your receipts instantly—so you can see your savings build up with every purchase.", icon: "🧠", stat: "95% accuracy", delay: 0, },
              { title: "Predictive Shopping Lists", description: "Get a curated shopping list that not only saves time but also unlocks the potential for memorable experiences.", icon: "✨", stat: "Save 22% on average", delay: 0.2, },
              { title: "Experience Rewards", description: "Turn your grocery savings into rewards that open doors to exclusive experiences and local deals.", icon: "🎉", stat: "Members unlock $127/month in rewards", delay: 0.4, },
            ].map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                transition={{ delay: feature.delay }}
              >
                <GlassMorphCard className="p-8 h-full flex flex-col">
                  <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-green-300/10 inline-block">
                    {/* MODIFIED: Animated icon on hover */}
                    <motion.span 
                      className="text-4xl"
                      whileHover={{ scale: 1.25, rotate: feature.icon === "🧠" ? [-5, 5, -5] : 10 }}
                      transition={{ type: "spring", stiffness: 300, damping: 10 }}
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
        <FloatingElement x="5%" y="20%" delay={0} size="xl" color="green" />
        <FloatingElement x="80%" y="60%" delay={1.5} size="lg" color="blue" />
        
        <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
          <motion.div 
            className="text-center mb-16 max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
          >
            <motion.span 
              className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-4"
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              Real Stories
            </motion.span>
            <motion.h2
              className="text-4xl md:text-5xl font-bold mb-6 text-gray-800"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              What Our Users Are <span className="text-emerald-500">Experiencing</span>
            </motion.h2>
            <motion.p
              className="text-xl text-gray-600"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              Discover how real users are transforming their everyday savings into memorable moments.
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
              { quote: "Thanks to Covered, I saved enough on groceries to enjoy a romantic dinner with my partner. It's more than saving money—it's about creating memories.", author: "Alex, Sydney", rating: 5, image: "👩‍🦰", },
              { quote: "I used my savings to treat my family to a fun day out at the zoo. Covered showed me that smart shopping can lead to unforgettable experiences!", author: "Jamie, Melbourne", rating: 5, image: "👨‍🦱", },
              { quote: "The meal recommendations not only saved me money but also inspired me to try new recipes and share amazing experiences with friends.", author: "Morgan, Adelaide", rating: 5, image: "👩", },
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                transition={{ delay: index * 0.2 }}
              >
                <GlassMorphCard className="p-8 relative overflow-hidden h-full flex flex-col">
                  {/* MODIFIED: Animated quote mark */}
                  <motion.div 
                    className="absolute -top-10 -right-10 text-9xl opacity-5 text-emerald-500"
                    initial={{ scale: 0.5, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 0.05 }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.8, delay: index * 0.1 + 0.3 }}
                  >
                    "
                  </motion.div>
                  <div className="flex mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
                      </svg>
                    ))}
                  </div>
                  <p className="text-lg text-gray-700 relative z-10 mb-6 flex-grow">
                    "{testimonial.quote}"
                  </p>
                  <div className="mt-auto flex items-center">
                    <motion.div // MODIFIED: Added hover effect to image container
                      className="mr-3 bg-gradient-to-br from-emerald-400/30 to-green-300/20 w-10 h-10 rounded-full flex items-center justify-center text-xl"
                      whileHover={{ scale: 1.15 }}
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
        <FloatingElement x="10%" y="30%" delay={0} size="lg" color="green" />
        <FloatingElement x="80%" y="20%" delay={2} size="xl" color="blue" />
        <FloatingElement x="60%" y="70%" delay={1} size="md" color="yellow" />
        
        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <motion.div
            className="bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl border border-white/50 p-12 overflow-hidden relative"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <motion.div 
              className="text-center max-w-3xl mx-auto relative z-10"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
            >
              {/* MODIFIED: Added animation to "Limited Time Offer" badge */}
              <motion.span 
                className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-6"
                variants={itemVariants}
                animate={{
                  scale: [1, 1.08, 1, 1.05, 1],
                  rotate: [0, 2, -2, 2, 0],
                  transition: { duration: 2.5, repeat: Infinity, delay: 0.5, ease: "easeInOut" }
                }}
              >
                Limited Time Offer
              </motion.span>
              
              <motion.h2
                className="text-4xl md:text-6xl font-bold mb-6 text-gray-800"
                variants={itemVariants}
              >
                Start Living <span className="text-emerald-500">Better</span> Today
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
                {/* MODIFIED: Added energetic pulse to the main CTA button */}
                <Button 
                  onClick={() => router.push("/dashboard")}
                  className="px-10 py-5 text-xl"
                  usePulse={true} // This will use energeticPulseVariants
                >
                  Begin Your Journey
                </Button>
                
                <p className="text-gray-500">
                  No credit card required • Cancel anytime
                </p>
              </motion.div>
              
              <motion.div
                className="mt-12 flex flex-wrap justify-center gap-8"
                variants={itemVariants}
              >
                {["Trusted by 2500+ users", "4.9/5 App Store Rating", "Featured in TechCrunch"].map((text, i) => (
                  <div key={i} className="flex items-center text-sm text-gray-500">
                    <svg className="w-5 h-5 mr-2 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                    </svg>
                    {text}
                  </div>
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
            <div className="flex space-x-8">
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Product</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  {/* NEW: Added motion.li for potential hover effects if desired */}
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Features</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Pricing</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Testimonials</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">How it works</motion.li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Company</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">About us</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Careers</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Press</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Contact</motion.li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Legal</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Privacy Policy</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Terms of Service</motion.li>
                  <motion.li whileHover={{ color: "rgb(16 185 129)" }} className="cursor-pointer">Cookies</motion.li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500">© 2025 Covered, Inc. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              {/* MODIFIED: Added hover effect to social icons */}
              <motion.svg whileHover={{ scale: 1.2, color: "rgb(16 185 129)" }} className="w-5 h-5 text-gray-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M22 5.5a8.5 8.5 0 01-2.8.8 4.3 4.3 0 001.9-2.4c-.9.5-1.8.9-2.9 1.1a4.3 4.3 0 00-7.3 3.9 12.3 12.3 0 01-8.9-4.5 4.3 4.3 0 001.3 5.7 4.2 4.2 0 01-1.9-.5v.1a4.3 4.3 0 003.4 4.2 4.3 4.3 0 01-1.9.1 4.3 4.3 0 004 3 8.5 8.5 0 01-5.3 1.8c-.3 0-.7 0-1-.1a12.1 12.1 0 006.5 1.9c7.8 0 12.1-6.5 12.1-12.1 0-.2 0-.4 0-.5a8.6 8.6 0 002.1-2.2z"></path></motion.svg>
              <motion.svg whileHover={{ scale: 1.2, color: "rgb(16 185 129)" }} className="w-5 h-5 text-gray-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.2a9.8 9.8 0 00-3.1 19V14h-2v-2h2v-1.5c0-2 1.2-3 3-3 .8 0 1.6.1 1.6.1v1.8h-.9c-.9 0-1.2.5-1.2 1.1V12h2l-.3 2h-1.7v7.2A9.8 9.8 0 0012 2.2z"></path></motion.svg>
              <motion.svg whileHover={{ scale: 1.2, color: "rgb(16 185 129)" }} className="w-5 h-5 text-gray-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v15H2V9z"></path><circle cx="4" cy="4" r="2"></circle></motion.svg>
              <motion.svg whileHover={{ scale: 1.2, color: "rgb(16 185 129)" }} className="w-5 h-5 text-gray-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"></path></motion.svg>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FrontCoverPage;