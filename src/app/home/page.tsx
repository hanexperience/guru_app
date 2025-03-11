"use client";
import React from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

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
      duration: 2
    }
  }
};

const FrontCoverPage = () => {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-green-50 overflow-hidden">
      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center min-h-screen text-center bg-gradient-to-br from-mint-100 to-seafoam-200 overflow-hidden"
        style={{ backgroundColor: "#e0f2f1" }} // Fallback for custom colors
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
            className="text-6xl md:text-8xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-teal-400 via-emerald-300 to-seafoam-400 drop-shadow-sm"
            style={{ color: "#4db6ac" }} // Fallback for custom gradient
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2 }}
          >
            Grocery Guru
          </motion.h1>
          <motion.p
            className="mt-6 text-xl md:text-2xl text-gray-700 font-medium"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 1 }}
          >
            Transforming receipts into intelligent grocery insights
            <span className="font-bold text-teal-500"> while others fall behind.</span>
          </motion.p>
          
          <motion.div className="mt-8 bg-white/50 backdrop-blur-md p-4 rounded-lg inline-block shadow-sm">
            <motion.p
              className="text-gray-700 font-medium"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 0.8 }}
            >
              <span className="text-teal-600 font-bold">2,547</span> users saving money this week!
            </motion.p>
          </motion.div>

          <motion.div 
            className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
          >
            <motion.button
              onClick={() => router.push("/dashboard")}
              className="px-8 py-4 rounded-full bg-gradient-to-r from-mint-400 to-seafoam-500 text-white font-bold text-lg hover:from-mint-500 hover:to-seafoam-600 shadow-lg transition-all duration-300 hover:shadow-xl"
              style={{ background: "linear-gradient(to right, #4db6ac, #80cbc4)" }} // Fallback for custom colors
              variants={pulseVariants}
              initial="initial"
              animate="animate"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
            >
              Start Saving Now
            </motion.button>
            <motion.p
              className="text-gray-600 mt-2 sm:mt-0 sm:ml-2 self-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.7 }}
            >
              <span className="text-teal-600">Limited offer:</span> First month free
            </motion.p>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-b from-blue-50 to-mint-50" 
        style={{ backgroundColor: "#e8f5e9" }} // Fallback for custom colors
      >
        <div className="max-w-7xl mx-auto px-4">
          <motion.h2
            className="text-3xl md:text-5xl font-bold text-center text-gray-800 mb-6"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={itemVariants}
          >
            What You're <span className="text-teal-500">Missing Out</span> On
          </motion.h2>
          <motion.p
            className="text-center text-gray-600 max-w-3xl mx-auto mb-16"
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
                color: "from-blue-200 to-blue-300",
                style: { background: "linear-gradient(to bottom right, #bbdefb, #90caf9)" },
                stat: "95% accuracy"
              },
              {
                title: "Predictive Shopping Lists",
                description:
                  "We predict what you'll need before you even know it – based on your unique habits.",
                icon: "✨",
                color: "from-mint-200 to-seafoam-300",
                style: { background: "linear-gradient(to bottom right, #b2dfdb, #80cbc4)" },
                stat: "Save 22% on average"
              },
              {
                title: "Exclusive Deals",
                description:
                  "Get personalized deals and discounts that match your shopping patterns.",
                icon: "💸",
                color: "from-green-200 to-mint-300",
                style: { background: "linear-gradient(to bottom right, #c8e6c9, #a5d6a7)" },
                stat: "Members save $127/month"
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
                <h3 className="text-2xl font-bold text-gray-800 mb-2 group-hover:text-teal-600 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-gray-600 mb-4">{feature.description}</p>
                <div className="bg-gray-50 rounded-lg p-2 inline-block border border-gray-100">
                  <p className="text-teal-600 font-bold">{feature.stat}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Live Activity Section */}
      <section className="py-16 bg-gradient-to-br from-mint-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div
            className="bg-white/80 border border-gray-100 rounded-xl p-6 backdrop-blur-md shadow-sm"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Live Activity</h2>
            <div className="space-y-3">
              {[
                { name: "Jessica from Boston", action: "just saved $42 on groceries" },
                { name: "Mark from Seattle", action: "predicted their weekly shopping list with 94% accuracy" },
                { name: "Aisha from Miami", action: "found 6 new recipes matching her diet preferences" },
                { name: "David from Austin", action: "got a personalized discount code for 15% off" },
              ].map((activity, index) => (
                <motion.div 
                  key={index}
                  className="flex items-center bg-mint-50/50 p-3 rounded-lg border border-gray-100"
                  style={{ backgroundColor: "rgba(232, 245, 233, 0.5)" }} // Fallback for custom colors
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.2, duration: 0.5 }}
                >
                  <div className="w-3 h-3 rounded-full bg-teal-400 mr-3 animate-pulse"></div>
                  <p className="text-gray-700">
                    <span className="font-semibold text-teal-600">{activity.name}</span> {activity.action} <span className="text-gray-400 text-sm">just now</span>
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gradient-to-br from-blue-50 to-mint-50">
        <div className="max-w-7xl mx-auto px-4">
          <motion.h2
            className="text-3xl md:text-5xl font-bold text-center text-gray-800 mb-6"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={itemVariants}
          >
            What Our Users Are <span className="text-teal-500">Raving</span> About
          </motion.h2>
          <motion.p
            className="text-center text-gray-600 max-w-3xl mx-auto mb-16"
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
                  "Since using Grocery Guru, I've cut my monthly grocery bill by 30%! The predictions are scary accurate.",
                author: "Alex, NYC",
                rating: 5,
                image: "👩‍🦰"
              },
              {
                quote:
                  "I was wasting so much food before. Now the app tells me exactly what I need and when I'll need it.",
                author: "Jamie, LA",
                rating: 5,
                image: "👨‍🦱"
              },
              {
                quote:
                  "The personalized meal recommendations have completely changed how I plan my week. So much time saved!",
                author: "Morgan, Chicago",
                rating: 5,
                image: "👩"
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
                    <span key={i} className="text-teal-400 text-xl">★</span>
                  ))}
                </div>
                <p className="text-xl italic text-gray-700 relative z-10">
                  "{testimonial.quote}"
                </p>
                <p className="mt-4 font-semibold text-teal-600">
                  - {testimonial.author}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Call To Action Section */}
      <section className="py-20 bg-gradient-to-b from-mint-100 to-seafoam-200 relative overflow-hidden"
        style={{ backgroundColor: "#e0f2f1" }} // Fallback for custom colors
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
              className="text-3xl md:text-5xl font-bold text-gray-800 mb-6"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
            >
              Start Saving <span className="text-teal-500">Today</span>
            </motion.h2>
            
            <motion.p
              className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
            >
              Join <span className="text-teal-600 font-bold">2,547+ users</span> who are already saving time, money, and reducing food waste. Limited time offer - first month completely free!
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
                className="px-10 py-5 rounded-full bg-gradient-to-r from-mint-400 to-seafoam-500 text-white font-bold text-xl shadow-md hover:shadow-seafoam-300/20 transition-all duration-300"
                style={{ background: "linear-gradient(to right, #4db6ac, #80cbc4)" }} // Fallback for custom colors
                variants={pulseVariants}
                initial="initial"
                animate="animate"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                Start Your Free Trial
              </motion.button>
              <p className="text-gray-500 text-sm">
                No credit card required • Cancel anytime
              </p>
            </motion.div>
            
            <motion.div
              className="mt-8 inline-block bg-mint-50/60 backdrop-blur-md rounded-full px-6 py-2 border border-gray-100"
              style={{ backgroundColor: "rgba(232, 245, 233, 0.6)" }} // Fallback for custom colors
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
            >
              <p className="text-gray-600">
                <span className="text-teal-400 animate-pulse">●</span> <span className="text-teal-600 font-bold">27 people</span> signed up in the last hour
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default FrontCoverPage;