"use client";
import React, { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import { useRouter } from "next/navigation";
import AnimatedLogo from "@/components/AnimatedLogo";

// Enhanced variants with more subtle and modern animations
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

// Modern components
const GlassMorphCard = ({ children, className = "", hoverEffect = true }) => {
  return (
    <motion.div
      className={`bg-white/60 backdrop-blur-lg border border-white/20 shadow-xl rounded-2xl ${className}`}
      whileHover={hoverEffect ? { y: -5, transition: { duration: 0.2 } } : {}}
    >
      {children}
    </motion.div>
  );
};

const Button = ({ onClick, children, primary = true, className = "" }) => {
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
    >
      {children}
    </motion.button>
  );
};

const FloatingElement = ({ x = 0, y = 0, delay = 0, size = "md", color = "green" }) => {
  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-32 h-32",
    lg: "w-64 h-64",
    xl: "w-96 h-96",
  };
  
  const colorClasses = {
    green: "bg-gradient-to-br from-emerald-300/20 to-green-200/10",
    blue: "bg-gradient-to-br from-teal-300/20 to-cyan-200/10",
    yellow: "bg-gradient-to-br from-yellow-300/20 to-amber-200/10",
  };

  return (
    <motion.div
      className={`absolute rounded-full backdrop-blur-sm ${sizeClasses[size]} ${colorClasses[color]}`}
      style={{
        x,
        y,
      }}
      initial={{ opacity: 0 }}
      animate={{
        opacity: [0.3, 0.6, 0.3],
        scale: [1, 1.05, 1],
        x: [x, x + 20, x],
        y: [y, y - 20, y],
      }}
      transition={{
        duration: Math.random() * 5 + 8,
        repeat: Infinity,
        delay,
      }}
    />
  );
};

const FrontCoverPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const featuresRef = useRef(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: "-100px" });
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  // Random positions for floating elements
  const floatingElements = [
    { x: "10%", y: "20%", delay: 0, size: "lg", color: "green" },
    { x: "70%", y: "15%", delay: 2, size: "md", color: "blue" },
    { x: "15%", y: "70%", delay: 1, size: "xl", color: "green" },
    { x: "80%", y: "60%", delay: 3, size: "sm", color: "yellow" },
    { x: "40%", y: "85%", delay: 2.5, size: "lg", color: "blue" },
  ];

  useEffect(() => {
    // Modern loading experience - slightly shorter for better UX
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  // Enhanced preloader
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-b from-emerald-50 to-green-50">
        <motion.div 
          className="w-80 h-80"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <AnimatedLogo />
          <motion.p 
            className="text-center text-emerald-600 font-medium mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 0.5 }}
          >
            Loading your experience...
          </motion.p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-green-50 overflow-hidden font-sans">
      {/* Hero Section - Modernized with asymmetric layout and better visual hierarchy */}
      <section className="relative flex min-h-screen overflow-hidden">
        {/* Background elements with parallax effect */}
        <div className="absolute inset-0 overflow-hidden">
          {floatingElements.map((el, i) => (
            <FloatingElement 
              key={i} 
              x={el.x} 
              y={el.y} 
              delay={el.delay} 
              size={el.size} 
              color={el.color} 
            />
          ))}
        </div>

        <motion.div 
          className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center justify-between w-full pt-24 md:pt-0"
          style={{ opacity: heroOpacity, scale: heroScale }}
        >
          {/* Left content area */}
          <motion.div 
            className="md:w-1/2 flex flex-col items-start text-left space-y-8 mb-12 md:mb-0"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.5 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="mb-4"
            >
              <span className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800">
                Redefining Savings
              </span>
            </motion.div>
            
            <motion.h1
              className="text-5xl md:text-7xl font-bold tracking-tight"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.2, delay: 0.2 }}
            >
              <span className="text-gray-800">Get</span>{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-green-400">
                Covered
              </span>
            </motion.h1>
            
            <motion.p
              className="text-xl md:text-2xl text-gray-600 max-w-lg font-light"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
            >
              Transform your everyday savings into{" "}
              <span className="font-medium text-emerald-600">
                extraordinary experiences
              </span>{" "}
              that enrich your life.
            </motion.p>
            
            <motion.div 
              className="flex flex-col sm:flex-row gap-4 mt-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.8 }}
            >
              <Button onClick={() => router.push("/login")}>
                Start Your Journey
              </Button>
              
              <Button onClick={() => router.push("/demo")} primary={false}>
                Watch Demo
              </Button>
            </motion.div>
            
            <motion.div 
              className="flex items-center space-x-6 mt-12"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.6, duration: 0.8 }}
            >
              <div className="flex -space-x-4">
                {[1, 2, 3, 4].map((i) => (
                  <div 
                    key={i}
                    className="w-12 h-12 rounded-full border-2 border-white bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-sm font-medium text-gray-600"
                  >
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-sm text-gray-600">Trusted by <span className="font-semibold text-emerald-600">2,547+</span> people</p>
                <div className="flex mt-1">
                  {Array(5).fill(0).map((_, i) => (
                    <svg key={i} className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
                    </svg>
                  ))}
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
              <motion.div 
                className="bg-gradient-to-br from-emerald-500/30 to-green-400/20 rounded-xl p-6 h-96 md:h-[500px] shadow-inner flex items-center justify-center"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.8 }}
              >
                <motion.div 
                  className="text-center px-6 py-8 bg-white/80 backdrop-blur-md rounded-xl shadow-lg border border-white/50 max-w-md"
                  whileHover={{ scale: 1.02, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" }}
                >
                  <div className="text-3xl mb-4">✨</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">Savings Overview</h3>
                  <p className="text-gray-600 mb-4">You've saved <span className="font-semibold text-emerald-600">$347</span> this month</p>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-600">Target</span>
                    <span className="text-emerald-600 font-medium">$500</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
                    <div className="bg-gradient-to-r from-emerald-500 to-green-400 h-2 rounded-full" style={{ width: "70%" }}></div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">Savings Goal: Weekend Getaway</span>
                    <span className="text-sm text-emerald-600 font-semibold">70%</span>
                  </div>
                </motion.div>
              </motion.div>
              
              {/* Stats overlay */}
              <motion.div 
                className="absolute bottom-6 left-6 md:bottom-8 md:left-8 px-4 py-2 bg-white/80 backdrop-blur-md rounded-lg shadow-sm border border-white/50"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5, duration: 0.8 }}
              >
                <p className="text-xs font-medium text-emerald-800">First month free • No credit card required</p>
              </motion.div>
            </GlassMorphCard>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section - Enhanced with better card design and animations */}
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
              {
                title: "Smart Receipt Analysis",
                description:
                  "Our AI extracts and organizes your receipts instantly—so you can see your savings build up with every purchase.",
                icon: "🧠",
                stat: "95% accuracy",
                delay: 0,
              },
              {
                title: "Predictive Shopping Lists",
                description:
                  "Get a curated shopping list that not only saves time but also unlocks the potential for memorable experiences.",
                icon: "✨",
                stat: "Save 22% on average",
                delay: 0.2,
              },
              {
                title: "Experience Rewards",
                description:
                  "Turn your grocery savings into rewards that open doors to exclusive experiences and local deals.",
                icon: "🎉",
                stat: "Members unlock $127/month in rewards",
                delay: 0.4,
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                transition={{ delay: feature.delay }}
              >
                <GlassMorphCard className="p-8 h-full flex flex-col">
                  <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-green-300/10 inline-block">
                    <span className="text-4xl">{feature.icon}</span>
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

      {/* Testimonials Section - Modern card design with subtle animations */}
      <section className="py-24 bg-gradient-to-br from-white to-emerald-50 relative overflow-hidden">
        {/* Background accents */}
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
              {
                quote:
                  "Thanks to Covered, I saved enough on groceries to enjoy a romantic dinner with my partner. It's more than saving money—it's about creating memories.",
                author: "Alex, Sydney",
                rating: 5,
                image: "👩‍🦰",
              },
              {
                quote:
                  "I used my savings to treat my family to a fun day out at the zoo. Covered showed me that smart shopping can lead to unforgettable experiences!",
                author: "Jamie, Melbourne",
                rating: 5,
                image: "👨‍🦱",
              },
              {
                quote:
                  "The meal recommendations not only saved me money but also inspired me to try new recipes and share amazing experiences with friends.",
                author: "Morgan, Adelaide",
                rating: 5,
                image: "👩",
              },
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                transition={{ delay: index * 0.2 }}
              >
                <GlassMorphCard className="p-8 relative overflow-hidden h-full flex flex-col">
                  <div className="absolute -top-10 -right-10 text-9xl opacity-5 text-emerald-500">
                    "
                  </div>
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
                    <div className="mr-3 bg-gradient-to-br from-emerald-400/30 to-green-300/20 w-10 h-10 rounded-full flex items-center justify-center text-xl">
                      {testimonial.image}
                    </div>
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

      {/* Call To Action Section - Modern design with strong visual hierarchy */}
      <section className="py-24 bg-gradient-to-br from-emerald-50 to-emerald-100 relative overflow-hidden">
        {/* Background elements */}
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
              <motion.span 
                className="px-4 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 inline-block mb-6"
                variants={itemVariants}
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
                <Button 
                  onClick={() => router.push("/dashboard")}
                  className="px-10 py-5 text-xl"
                >
                  Begin Your Journey
                </Button>
                
                <p className="text-gray-500">
                  No credit card required • Cancel anytime
                </p>
              </motion.div>
              
              {/* Social proof */}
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
                  <li>Features</li>
                  <li>Pricing</li>
                  <li>Testimonials</li>
                  <li>How it works</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Company</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>About us</li>
                  <li>Careers</li>
                  <li>Press</li>
                  <li>Contact</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-3">Legal</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>Privacy Policy</li>
                  <li>Terms of Service</li>
                  <li>Cookies</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500">© 2025 Covered, Inc. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <svg className="w-5 h-5 text-gray-500 hover:text-emerald-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M22 5.5a8.5 8.5 0 01-2.8.8 4.3 4.3 0 001.9-2.4c-.9.5-1.8.9-2.9 1.1a4.3 4.3 0 00-7.3 3.9 12.3 12.3 0 01-8.9-4.5 4.3 4.3 0 001.3 5.7 4.2 4.2 0 01-1.9-.5v.1a4.3 4.3 0 003.4 4.2 4.3 4.3 0 01-1.9.1 4.3 4.3 0 004 3 8.5 8.5 0 01-5.3 1.8c-.3 0-.7 0-1-.1a12.1 12.1 0 006.5 1.9c7.8 0 12.1-6.5 12.1-12.1 0-.2 0-.4 0-.5a8.6 8.6 0 002.1-2.2z"></path>
              </svg>
              <svg className="w-5 h-5 text-gray-500 hover:text-emerald-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.2a9.8 9.8 0 00-3.1 19V14h-2v-2h2v-1.5c0-2 1.2-3 3-3 .8 0 1.6.1 1.6.1v1.8h-.9c-.9 0-1.2.5-1.2 1.1V12h2l-.3 2h-1.7v7.2A9.8 9.8 0 0012 2.2z"></path>
              </svg>
              <svg className="w-5 h-5 text-gray-500 hover:text-emerald-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v15H2V9z"></path>
                <circle cx="4" cy="4" r="2"></circle>
              </svg>
              <svg className="w-5 h-5 text-gray-500 hover:text-emerald-500 cursor-pointer transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"></path>
              </svg>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FrontCoverPage;