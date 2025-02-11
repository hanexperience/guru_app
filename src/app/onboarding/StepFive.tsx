"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

export default function StepFive({ onPrev }: { onPrev: () => void }) {
  const router = useRouter();

  const handleGetStarted = () => {
    router.push("/dashboard"); // Update this to the correct route
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="text-center p-6 max-w-lg"
    >
      <h1 className="text-4xl font-bold text-white">
        You're ready to get started.
      </h1>
      <p className="text-lg text-gray-300 mt-3">
        Your personal AI concierge is waiting. Let’s begin.
      </p>

      <button
        onClick={handleGetStarted}
        className="bg-primary text-white px-6 py-3 rounded-lg mt-6 hover:bg-primary-dark transition-all"
      >
        Start Now
      </button>

      <button
        onClick={onPrev}
        className="text-gray-400 mt-4 block hover:text-white"
      >
        Back
      </button>
    </motion.div>
  );
}
