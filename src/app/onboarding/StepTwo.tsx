"use client";
import { useState, useEffect } from "react";
import AIText from "@/components/AIText";
import { motion } from "framer-motion";

export default function StepTwo({ onNext }: { onNext: () => void }) {
    const messages = [
        "Analyzing your habits...",
        "Understanding your preferences...",
        "Customizing your experience...",
    ];

    return (
        <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
            <motion.div
                animate={{ opacity: [0.2, 1, 0.2] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute w-24 h-24 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
            />
            <AIText messages={messages} onComplete={onNext} />
        </div>
    );
}
