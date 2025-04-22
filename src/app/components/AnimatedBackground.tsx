// components/AnimatedBackground.tsx
import { motion } from "framer-motion";
export default function AnimatedBackground() {
  return (
    <>
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3], scale: [1,1.2,1], rotate: [0,45,0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{ background: "linear-gradient(to right, #7dd3fc, #a78bfa)" }}
      />
      <motion.div
        animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2,1,1.2], rotate: [0,-45,0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{ background: "linear-gradient(to right, #60a5fa, #8b5cf6)" }}
      />
    </>
  );
}
