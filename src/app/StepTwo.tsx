"use client";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

export default function StepTwo({ onNext }) {
    const messages = [
        "Analyzing your habits...",
        "Understanding your preferences...",
        "Customizing your experience...",
    ];

    const [currentMessage, setCurrentMessage] = useState(0);
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const messageTimer = setTimeout(() => {
            const intervalId = setInterval(() => {
                setVisible(false);
                setTimeout(() => {
                    setCurrentMessage((prev) => {
                        if (prev === messages.length - 1) {
                            clearInterval(intervalId);
                            onNext();
                            return prev;
                        }
                        return prev + 1;
                    });
                    setVisible(true);
                }, 500);
            }, 3000);

            return () => clearInterval(intervalId);
        }, 0);

        return () => clearTimeout(messageTimer);
    }, [messages, onNext]);

    return (
        <div className="fixed inset-0 flex flex-col items-center justify-center text-white">
            {/* Static background gradient */}
            <div className="fixed inset-0 bg-black">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-900/30 to-teal-900/30 blur-3xl" />
            </div>

            {/* Central pulsing orb with enhanced animation */}
            <motion.div
                animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.4, 0.8, 0.4],
                    rotate: 360
                }}
                transition={{ 
                    duration: 4, 
                    repeat: Infinity,
                    ease: "easeInOut",
                    rotate: {
                        duration: 8,
                        ease: "linear"
                    }
                }}
                className="absolute w-32 h-32 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
            />

            {/* Orbiting particles */}
            {[...Array(3)].map((_, i) => (
                <motion.div
                    key={i}
                    animate={{
                        rotate: 360,
                        scale: [1, 1.2, 1],
                        opacity: [0.3, 0.6, 0.3]
                    }}
                    transition={{
                        duration: 8,
                        repeat: Infinity,
                        delay: i * 2,
                        ease: "linear"
                    }}
                    style={{
                        position: 'absolute',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: 'white',
                        filter: 'blur(2px)',
                        transformOrigin: '50% 100px'
                    }}
                />
            ))}

            {/* Animated text */}
            <AnimatePresence mode="wait">
                {visible && (
                    <motion.div
                        key={currentMessage}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.5 }}
                        className="relative z-10 text-center"
                    >
                        <motion.h2
                            animate={{
                                opacity: [0.7, 1, 0.7],
                            }}
                            transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: "easeInOut"
                            }}
                            className="text-3xl font-bold tracking-wider"
                        >
                            {messages[currentMessage]}
                        </motion.h2>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}