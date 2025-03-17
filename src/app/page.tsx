"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import AnimatedLogo from "@/components/AnimatedLogo";
import SavingsCalculator from "@/components/SavingsCalculator";


const ScrollDownArrow = () => {
  return (
    <motion.div
      className="absolute bottom-4 left-1/2 transform -translate-x-1/2 cursor-pointer"
      initial={{ y: 0 }}
      animate={{ y: [0, 10, 0] }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      onClick={() =>
        window.scrollTo({
          top: window.innerHeight,
          behavior: "smooth",
        })
      }
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-8 w-8 text-gray-700"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
      </svg>
    </motion.div>
  );
};




const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

const pulseVariants = {
  initial: { scale: 1 },
  animate: {
    scale: [1, 1.05, 1],
    transition: {
      repeat: Infinity,
      repeatType: "reverse",
      duration: 2,
    },
  },
};

const FrontCoverPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Display the logo for 5 seconds
    const timer = setTimeout(() => {
      setLoading(false);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // Preloader with the AnimatedLogo centered in a small container
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-b from-[#e2fff4] to-[#baffe5]">
        <div className="w-60 h-60">
          <AnimatedLogo />
        </div>
      </div>
    );
  }


  // Once loading is complete, render the full landing page with updated colors
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e2fff4] to-[#baffe5] overflow-hidden">
      
      {/* Hero Section */}
      <section
        className="relative flex flex-col items-center justify-center min-h-screen text-center bg-gradient-to-br from-[#e2fff4] to-[#baffe5] overflow-hidden"
        style={{ backgroundColor: "#80ffcf" }} // Fallback for custom colours
      >
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-white/40 backdrop-blur-sm"
              style={{
                width: Math.random() * 200 + 100,
                height: Math.random() * 200 + 100,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{
                opacity: [0.2, 0.4, 0.2],
                scale: [1, 1.2, 1],
                x: [0, Math.random() * 50 - 25, 0],
                y: [0, Math.random() * 50 - 25, 0],
              }}
              transition={{
                duration: Math.random() * 5 + 10,
                repeat: Infinity,
                delay: Math.random() * 5,
              }}
            />
          ))}
        </div>

        <motion.div
          className="relative z-10 max-w-3xl mx-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
            <motion.h1
            className="text-6xl md:text-8xl font-extrabold bg-clip-text text-transparent drop-shadow-sm"
            style={{
              backgroundImage:
              "linear-gradient(90deg,rgb(255, 0, 0), #2A9D8F, #80ffcf)",
              color: "#2A9D8F",
            }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2 }}
            >
            Covered
            </motion.h1>
          <motion.p
            className="mt-6 text-xl md:text-2xl font-medium"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 1 }}
            style={{
              // Use a slightly darker tint with some opacity
              color: "rgba(0, 200, 150, 0.9)",
            }}
          >
            Spend Wisely
            <span className="font-bold" style={{ color: "#2A9D8F" }}>
              {" "}
              Stop Waste
            </span>
          </motion.p>
          <motion.div className="mt-8 bg-white/50 backdrop-blur-md p-4 rounded-lg inline-block shadow-sm">
            <motion.p
              className="font-medium"
              style={{ color: "#009e74" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 0.8 }}
            >
              <span className="font-bold" style={{ color: "#00ff9f" }}>
                2,547
              </span>{" "}
              people saving money this week!
            </motion.p>
          </motion.div>

          <motion.div
            className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
          >
            <motion.button
              onClick={() => router.push("/welcome")}
              className="px-8 py-4 rounded-full text-white font-bold text-lg shadow-lg transition-all duration-300 hover:shadow-xl"
              style={{
                background: "linear-gradient(to right, #00ff9f, #3effb6)",
              }}
              variants={pulseVariants}
              initial="initial"
              animate="animate"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
            >
              Join Waitlist
            </motion.button>
            <motion.p
              className="mt-2 sm:mt-0 sm:ml-2 self-center"
              style={{ color: "#009e74" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.7 }}
            >
              <span style={{ color: "#00ff9f" }}>Private Access Only:</span> Join the Waitlist
            </motion.p>
          </motion.div>
        </motion.div>
        <ScrollDownArrow />
      </section>

      {/* Features Section */}
      <section
        className="py-20 bg-gradient-to-b from-[#e2fff4] to-[#baffe5]"
        style={{ backgroundColor: "#e2fff4" }}
      >
        <div className="max-w-7xl mx-auto px-4">
          <motion.h2
            className="text-3xl md:text-5xl font-bold text-center mb-6"
            style={{ color: "#009e74" }}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={itemVariants}
          >
            What You're <span style={{ color: "#00ff9f" }}>Missing Out</span> On
          </motion.h2>
          <motion.p
            className="text-center max-w-3xl mx-auto mb-16"
            style={{ color: "#009e74" }}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={itemVariants}
          >
            Join thousands who are already saving time and money with our AI-powered grocery assistant
          </motion.p>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={containerVariants}
          >
            {[
              {
                title: "Smart Receipt Analysis",
                description:
                  "Our AI extracts data from your receipts instantly, saving you hours of manual tracking.",
                icon: "🧠",
                color: "from-[#00ff9f] to-[#3effb6]",
                style: { background: "linear-gradient(to bottom right, #3effb6, #80ffcf)" },
                stat: "95% accuracy",
              },
              {
                title: "Predictive Shopping Lists",
                description:
                  "We predict what you'll need before you even know it – based on your unique habits.",
                icon: "✨",
                color: "from-[#00ff9f] to-[#80ffcf]",
                style: { background: "linear-gradient(to bottom right, #3effb6, #80ffcf)" },
                stat: "Save 22% on average",
              },
              {
                title: "Exclusive Deals",
                description:
                  "Get personalized deals and discounts that match your shopping patterns.",
                icon: "💸",
                color: "from-[#3effb6] to-[#80ffcf]",
                style: { background: "linear-gradient(to bottom right, #3effb6, #80ffcf)" },
                stat: "Members save $127/month",
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                className="bg-white/80 p-8 rounded-xl border border-gray-100 shadow-sm backdrop-blur-md hover:bg-white transition-all duration-300 group"
                variants={itemVariants}
                whileHover={{ y: -10, transition: { duration: 0.3 } }}
              >
                <div
                  className={`inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br ${feature.color} mb-6 text-3xl`}
                  style={feature.style}
                >
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-bold mb-2 group-hover:text-[#00ff9f] transition-colors" style={{ color: "#009e74" }}>
                  {feature.title}
                </h3>
                <p className="mb-4" style={{ color: "#009e74" }}>{feature.description}</p>
                <div className="bg-gray-50 rounded-lg p-2 inline-block border border-gray-100">
                  <p className="font-bold" style={{ color: "#00ff9f" }}>{feature.stat}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

{/* NEW SECTION: Savings Calculator */}
<section className="py-16 bg-gradient-to-b from-[#baffe5] to-[#80ffcf]">
  <div className="max-w-7xl mx-auto px-4">
    <motion.div
      className="text-center mb-12"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      <h2 
        className="text-3xl md:text-5xl font-bold mb-4" 
        style={{ color: "#009e74" }}
      >
        See How Much You Could <span style={{ color: "#00ff9f" }}>Save</span>
      </h2>
      <p 
        className="max-w-2xl mx-auto" 
        style={{ color: "#009e74" }}
      >
        Adjust the sliders below to calculate your potential savings with Covered
      </p>
    </motion.div>
    
    <div className="flex justify-center">
      <SavingsCalculator />
    </div>
  </div>
</section>
      {/* Live Activity Section */}
      <section className="py-16 bg-gradient-to-br from-[#80ffcf] to-[#e2fff4]">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div
            className="bg-white/80 border border-gray-100 rounded-xl p-6 backdrop-blur-md shadow-sm"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-2xl font-bold mb-4" style={{ color: "#009e74" }}>Live Activity</h2>
            <div className="space-y-3">
              {[
                { name: "Jessica from Wagga Wagga", action: "just saved $42 on groceries" },
                { name: "Mark from Newcastle", action: "predicted their weekly shopping list with 94% accuracy" },
                { name: "Aisha from Melbourne", action: "found 6 new recipes matching her diet preferences" },
                { name: "David from Perth", action: "got a personalized discount code for 15% off" },
              ].map((activity, index) => (
                <motion.div
                  key={index}
                  className="flex items-center p-3 rounded-lg border border-gray-100"
                  style={{ backgroundColor: "rgba(226, 255, 244, 0.5)" }}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.2, duration: 0.5 }}
                >
                  <div className="w-3 h-3 rounded-full bg-[#00ff9f] mr-3 animate-pulse"></div>
                  <p style={{ color: "#009e74" }}>
                    <span className="font-semibold" style={{ color: "#00ff9f" }}>{activity.name}</span> {activity.action} <span className="text-sm" style={{ color: "#3effb6" }}>just now</span>
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gradient-to-br from-[#e2fff4] to-[#baffe5]">
        <div className="max-w-7xl mx-auto px-4">
          <motion.h2
            className="text-3xl md:text-5xl font-bold text-center mb-6"
            style={{ color: "#009e74" }}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={itemVariants}
          >
            What Our Users Are <span style={{ color: "#00ff9f" }}>Raving</span> About
          </motion.h2>
          <motion.p
            className="text-center max-w-3xl mx-auto mb-16"
            style={{ color: "#009e74" }}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={itemVariants}
          >
            Don't take our word for it – see what our community is saying
          </motion.p>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={containerVariants}
          >
            {[
              {
                quote:
                  "Since using Covered, I've cut my monthly grocery bill by 30%! The predictions are very accurate",
                author: "Alex, Sydney",
                rating: 5,
                image: "👩‍🦰",
              },
              {
                quote:
                  "I was wasting so much food before. Now the app tells me exactly what I need and when I'll need it.",
                author: "Jamie, Melbourne",
                rating: 5,
                image: "👨‍🦱",
              },
              {
                quote:
                  "The personalized meal recommendations have completely changed how I plan my week. So much time saved!",
                author: "Morgan, Adelaide",
                rating: 5,
                image: "👩",
              },
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                className="bg-white/80 p-8 rounded-xl border border-gray-100 shadow-sm backdrop-blur-md relative overflow-hidden group"
                variants={itemVariants}
                whileHover={{ y: -10, transition: { duration: 0.3 } }}
              >
                <div className="absolute -top-6 -right-6 text-8xl opacity-10 group-hover:opacity-20 transition-opacity">
                  {testimonial.image}
                </div>
                <div className="flex mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i} className="text-[#00ff9f] text-xl">★</span>
                  ))}
                </div>
                <p className="text-xl italic relative z-10" style={{ color: "#009e74" }}>
                  "{testimonial.quote}"
                </p>
                <p className="mt-4 font-semibold" style={{ color: "#00ff9f" }}>
                  - {testimonial.author}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Call To Action Section */}
      <section
        className="py-20 bg-gradient-to-b from-[#80ffcf] to-[#e2fff4] relative overflow-hidden"
        style={{ backgroundColor: "#80ffcf" }}
      >
        {/* Animated elements */}
        <div className="absolute inset-0">
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-white/40"
              style={{
                width: Math.random() * 300 + 200,
                height: Math.random() * 300 + 200,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              initial={{ opacity: 0 }}
              animate={{
                opacity: 0.3,
                scale: [1, 1.2, 1],
                x: [0, 30, 0],
                y: [0, 30, 0],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                delay: i * 2,
              }}
            />
          ))}
        </div>

        <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
          <motion.div
            className="bg-white/80 backdrop-blur-md border border-gray-100 rounded-2xl p-10 shadow-sm"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <motion.h2
              className="text-3xl md:text-5xl font-bold mb-6"
              style={{ color: "#009e74" }}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
            >
              Start Saving <span style={{ color: "#00ff9f" }}>Today</span>
            </motion.h2>

            <motion.p
              className="text-xl mb-8 max-w-3xl mx-auto"
              style={{ color: "#009e74" }}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
            >
              Join <span className="font-bold" style={{ color: "#00ff9f" }}>2,547+ users</span> who are already saving time, money, and reducing food waste. Limited time offer – first month completely free!
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
            >
              <motion.button
                onClick={() => router.push("/dashboard")}
                className="px-10 py-5 rounded-full text-white font-bold text-xl shadow-md transition-all duration-300"
                style={{ background: "linear-gradient(to right, #00ff9f, #3effb6)" }}
                variants={pulseVariants}
                initial="initial"
                animate="animate"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                Join the Waitlist
              </motion.button>
              <p className="text-gray-500 text-sm">
                Currently only private invites accepted
              </p>
            </motion.div>

            <motion.div
              className="mt-8 inline-block rounded-full px-6 py-2 border border-gray-100"
              style={{ backgroundColor: "rgba(128, 255, 207, 0.6)" }}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
            >
              <p className="text-gray-600">
                <span className="animate-pulse" style={{ color: "#00ff9f" }}>●</span> <span className="font-bold" style={{ color: "#00ff9f" }}>27 people</span> signed up in the last hour
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default FrontCoverPage;