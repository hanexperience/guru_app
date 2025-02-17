"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

export default function Features() {
  const router = useRouter();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center min-h-screen bg-black text-white"
    >
      <h1 className="text-4xl font-bold">🔥 COMING SOON🔥</h1>
      <p className="text-lg text-gray-300 mt-4">
        We are working on getting budget Optimization ready!
      </p>

      <button
        className="bg-accent text-white px-6 py-3 rounded-lg mt-6 hover:bg-red-500 transition-all"
        onClick={() => router.push("/dashboard")}
      >
        Back to Dashboard
      </button>
    </motion.div>
  );
}
