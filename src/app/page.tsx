
"use client";
import React, { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

// Enhanced modern animations
const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { 
      duration: 0.6, 
      ease: [0.25, 0.46, 0.45, 0.94] 
    } 
  },
};

// Ultra-modern glassmorphism card
const GlassCard = ({ children, className = "", hover = true }) => {
  return (
    <motion.div
      className={`bg-white/90 backdrop-blur-xl border border-emerald-200/40 shadow-lg rounded-3xl overflow-hidden ${className}`}
      whileHover={hover ? { 
        y: -8, 
        scale: 1.02,
        boxShadow: "0 25px 50px -12px rgba(16, 185, 129, 0.15)",
        transition: { duration: 0.3, ease: "easeOut" }
      } : {}}
    >
      {children}
    </motion.div>
  );
};

// Modern button with micro-interactions
const Button = ({ onClick, children, variant = "primary", className = "", size = "lg" }) => {
  const variants = {
    primary: "bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 text-white shadow-lg hover:shadow-emerald-400/25",
    secondary: "bg-white/90 text-emerald-700 border border-emerald-200 backdrop-blur-sm hover:bg-white",
    ghost: "text-emerald-600 hover:bg-emerald-100/50"
  };
  
  const sizes = {
    sm: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-lg",
    xl: "px-12 py-5 text-xl"
  };

  return (
    <motion.button
      onClick={onClick}
      className={`${variants[variant]} ${sizes[size]} rounded-full font-bold transition-all duration-300 ${className}`}
      whileHover={{ 
        scale: 1.05,
        transition: { duration: 0.2 }
      }}
      whileTap={{ scale: 0.95 }}
    >
      <motion.span
        initial={{ y: 0 }}
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
      >
        {children}
      </motion.span>
    </motion.button>
  );
};

// Animated background orbs
const FloatingOrb = ({ size = 400, color = "emerald", delay = 0, x = "50%", y = "50%" }) => {
  const colors = {
    emerald: "bg-gradient-to-br from-emerald-200/30 to-teal-100/20",
    cyan: "bg-gradient-to-br from-teal-200/30 to-emerald-100/20",
    purple: "bg-gradient-to-br from-emerald-300/20 to-teal-200/20",
    yellow: "bg-gradient-to-br from-teal-200/30 to-emerald-200/20"
  };

  return (
    <motion.div
      className={`absolute rounded-full ${colors[color]} blur-xl`}
      style={{
        width: size,
        height: size,
        left: x,
        top: y,
        transform: "translate(-50%, -50%)"
      }}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{
        scale: [0.8, 1.2, 0.8],
        opacity: [0.3, 0.6, 0.3],
        x: [0, 30, -30, 0],
        y: [0, -40, 20, 0],
      }}
      transition={{
        duration: 20 + Math.random() * 10,
        repeat: Infinity,
        delay,
        ease: "easeInOut"
      }}
    />
  );
};

// Particle system for extra visual flair
const ParticleField = () => {
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 1,
    delay: Math.random() * 5
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute bg-emerald-300/20 rounded-full"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
          }}
          animate={{
            y: [0, -100, 0],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 10 + Math.random() * 10,
            repeat: Infinity,
            delay: particle.delay,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );
};

const ModernLandingPage = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.3], [1, 0.9]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ 
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100 text-gray-800 overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Dynamic background */}
        <div className="absolute inset-0">
          <FloatingOrb size={600} color="emerald" delay={0} x="20%" y="30%" />
          <FloatingOrb size={400} color="cyan" delay={2} x="80%" y="20%" />
          <FloatingOrb size={500} color="purple" delay={4} x="70%" y="70%" />
          <FloatingOrb size={300} color="yellow" delay={1} x="10%" y="80%" />
          <ParticleField />
        </div>

        {/* Interactive cursor glow */}
        <div 
          className="absolute w-96 h-96 bg-emerald-300/20 rounded-full blur-3xl pointer-events-none transition-all duration-1000 ease-out"
          style={{
            left: `${mousePosition.x}%`,
            top: `${mousePosition.y}%`,
            transform: 'translate(-50%, -50%)'
          }}
        />

        <motion.div 
          className="relative z-10 max-w-7xl mx-auto px-6 text-center"
          style={{ opacity: heroOpacity, scale: heroScale }}
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mb-8"
          >
            <span className="px-6 py-2 rounded-full text-sm font-medium bg-emerald-100 text-emerald-700 border border-emerald-200 backdrop-blur-sm">
              ✨ Revolutionary Savings Platform
            </span>
          </motion.div>

          <motion.h1
            className="text-6xl md:text-8xl font-black mb-8 leading-tight"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
          >
            <span className="bg-gradient-to-r from-gray-700 via-gray-800 to-gray-900 bg-clip-text text-transparent">
              Get
            </span>{" "}
            <span className="relative">
              <span className="bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 bg-clip-text text-transparent">
                Covered
              </span>
              <motion.div
                className="absolute -inset-2 bg-gradient-to-r from-emerald-300/20 to-teal-300/20 blur-xl -z-10"
                animate={{
                  scale: [1, 1.1, 1],
                  opacity: [0.5, 0.8, 0.5]
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
            </span>
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto mb-12 leading-relaxed"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.8 }}
          >
            Transform your everyday spending into{" "}
            <span className="text-transparent bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text font-semibold">
              extraordinary experiences
            </span>{" "}
            with AI-powered savings that actually matter.
          </motion.p>

          <motion.div 
            className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
          >
            <Button size="xl" className="shadow-2xl shadow-emerald-400/20">
              🚀 Start Your Journey
            </Button>
            
            <Button variant="secondary" size="xl">
              📺 Watch Demo
            </Button>
          </motion.div>

          {/* Social proof with modern styling */}
          <motion.div
            className="flex flex-wrap justify-center gap-8 items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6, duration: 0.8 }}
          >
            <div className="flex items-center space-x-4">
              <div className="flex -space-x-3">
                {[
                  { bg: "from-pink-400 to-red-400", emoji: "👩‍💼" },
                  { bg: "from-blue-400 to-purple-400", emoji: "👨‍🚀" },
                  { bg: "from-emerald-400 to-teal-400", emoji: "👩‍🎨" },
                  { bg: "from-teal-400 to-emerald-500", emoji: "👨‍💻" }
                ].map((user, i) => (
                  <motion.div 
                    key={i}
                    className={`w-14 h-14 rounded-full bg-gradient-to-br ${user.bg} flex items-center justify-center text-xl border-2 border-white shadow-lg`}
                    whileHover={{ scale: 1.1, zIndex: 10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {user.emoji}
                  </motion.div>
                ))}
              </div>
              <div className="text-left">
                <p className="text-emerald-700 font-semibold">2,547+ happy users</p>
                <div className="flex items-center space-x-1">
                  {Array(5).fill(0).map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 1.8 + i * 0.1 }}
                    >
                      <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </motion.div>
                  ))}
                  <span className="text-sm text-gray-500 ml-2">4.9/5</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div 
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 border-2 border-emerald-400/50 rounded-full flex justify-center">
            <div className="w-1 h-3 bg-emerald-400/70 rounded-full mt-2" />
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/50 to-emerald-50/80" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <motion.div 
            className="text-center mb-20"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <span className="px-6 py-2 rounded-full text-sm font-medium bg-emerald-100 text-emerald-700 border border-emerald-200 backdrop-blur-sm mb-6 inline-block">
              💡 Intelligent Features
            </span>
            <h2 className="text-5xl md:text-6xl font-bold mb-8">
              <span className="bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">
                Redefine Your
              </span>{" "}
              <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                Relationship
              </span>
              <br />
              <span className="bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">
                With Money
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Experience the future of financial wellness with features designed to turn your spending into meaningful moments.
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            {[
              {
                icon: "🧠",
                title: "AI Receipt Intelligence",
                description: "Our neural network analyzes every purchase, finding hidden savings opportunities you never knew existed.",
                stat: "97% accuracy",
                gradient: "from-emerald-100 to-teal-100",
                delay: 0
              },
              {
                icon: "✨",
                title: "Predictive Shopping",
                description: "Machine learning creates personalized shopping lists that maximize savings while minimizing effort.",
                stat: "32% avg savings",
                gradient: "from-emerald-100 to-emerald-200",
                delay: 0.2
              },
              {
                icon: "🎯",
                title: "Experience Rewards",
                description: "Transform saved dollars into curated experiences, local adventures, and exclusive opportunities.",
                stat: "$184/month unlocked",
                gradient: "from-teal-100 to-emerald-100",
                delay: 0.4
              },
            ].map((feature, index) => (
              <motion.div key={index} variants={itemVariants}>
                <GlassCard className="p-8 h-full group">
                  <div className={`mb-6 p-4 rounded-2xl bg-gradient-to-br ${feature.gradient} inline-block`}>
                    <span className="text-5xl">{feature.icon}</span>
                  </div>
                  <h3 className="text-2xl font-bold mb-4 text-gray-800 group-hover:text-emerald-700 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 mb-6 leading-relaxed">{feature.description}</p>
                  <div className="inline-flex items-center px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium border border-emerald-200">
                    📈 {feature.stat}
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-32 relative overflow-hidden">
        <FloatingOrb size={800} color="emerald" delay={0} x="10%" y="50%" />
        <FloatingOrb size={600} color="purple" delay={3} x="90%" y="30%" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <motion.div 
            className="text-center mb-20"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <span className="px-6 py-2 rounded-full text-sm font-medium bg-emerald-100 text-emerald-700 border border-emerald-200 backdrop-blur-sm mb-6 inline-block">
              💬 Success Stories
            </span>
            <h2 className="text-5xl md:text-6xl font-bold mb-8">
              <span className="bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">
                Real People,
              </span>{" "}
              <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                Real Results
              </span>
            </h2>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {[
              {
                quote: "Covered didn't just save me money—it gave me the confidence to book that weekend getaway I'd been dreaming about. The AI found savings I never would have noticed.",
                author: "Alex Chen",
                role: "Marketing Director",
                avatar: "👩‍💼",
                gradient: "from-pink-400 to-red-400"
              },
              {
                quote: "The predictive shopping feature is like having a financial advisor in my pocket. I'm saving 35% on groceries and using those savings for date nights with my partner.",
                author: "Jordan Rivera",
                role: "Software Engineer",
                avatar: "👨‍💻",
                gradient: "from-blue-400 to-purple-400"
              },
              {
                quote: "I never thought grocery shopping could be exciting until Covered turned my savings into concert tickets and art classes. It's completely changed how I think about money.",
                author: "Sam Kim",
                role: "Graphic Designer",
                avatar: "👩‍🎨",
                gradient: "from-emerald-400 to-teal-400"
              },
            ].map((testimonial, index) => (
              <motion.div key={index} variants={itemVariants}>
                <GlassCard className="p-8 h-full">
                  <div className="flex mb-4">
                    {Array(5).fill(0).map((_, i) => (
                      <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <p className="text-lg text-gray-700 mb-8 leading-relaxed italic">
                    "{testimonial.quote}"
                  </p>
                  <div className="flex items-center">
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${testimonial.gradient} flex items-center justify-center text-xl mr-4`}>
                      {testimonial.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{testimonial.author}</p>
                      <p className="text-sm text-gray-500">{testimonial.role}</p>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-100/50 via-teal-50/30 to-emerald-50/50" />
        <FloatingOrb size={1000} color="emerald" delay={0} x="50%" y="50%" />
        
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <GlassCard className="p-16">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <span className="px-6 py-2 rounded-full text-sm font-medium bg-emerald-100 text-emerald-700 border border-emerald-200 backdrop-blur-sm mb-8 inline-block">
                🚀 Limited Beta Access
              </span>
              
              <h2 className="text-5xl md:text-6xl font-bold mb-8">
                <span className="bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">
                  Ready to Transform
                </span>{" "}
                <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                  Your Future?
                </span>
              </h2>

              <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
                Join the <span className="text-emerald-600 font-semibold">2,547+ early adopters</span> who are already living richer lives through smarter spending. Your transformation starts with a single click.
              </p>

              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
                <Button size="xl" className="shadow-2xl shadow-emerald-400/30">
                  🎉 Get Early Access
                </Button>
                <p className="text-gray-500">
                  Free for 30 days • No credit card required
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                {[
                  { icon: "🛡️", text: "Bank-level security" },
                  { icon: "⚡", text: "Instant setup" },
                  { icon: "🎯", text: "Cancel anytime" }
                ].map((feature, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <span className="text-3xl mb-2">{feature.icon}</span>
                    <span className="text-gray-600">{feature.text}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </GlassCard>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 bg-white/90 backdrop-blur-sm border-t border-emerald-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-3xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent mb-4">
                Covered
              </h3>
              <p className="text-gray-600 mb-6 max-w-md">
                Transforming everyday spending into extraordinary experiences through intelligent savings technology.
              </p>
              <div className="flex space-x-4">
                {["twitter", "linkedin", "instagram"].map((social) => (
                  <motion.div
                    key={social}
                    className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center cursor-pointer"
                    whileHover={{ scale: 1.1, backgroundColor: "rgba(16, 185, 129, 0.2)" }}
                  >
                    <span className="text-emerald-600">📱</span>
                  </motion.div>
                ))}
              </div>
            </div>
            
            {[
              {
                title: "Product",
                links: ["Features", "Pricing", "Security", "API"]
              },
              {
                title: "Company",
                links: ["About", "Careers", "Press", "Contact"]
              }
            ].map((section, i) => (
              <div key={i}>
                <h4 className="font-semibold text-gray-800 mb-4">{section.title}</h4>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-gray-600 hover:text-emerald-600 transition-colors">
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          
          <div className="pt-8 border-t border-emerald-100 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-500 text-sm">
              © 2025 Covered, Inc. All rights reserved.
            </p>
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

