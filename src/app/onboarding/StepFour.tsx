"use client";
import { motion } from "framer-motion";

export default function StepFour({ preferences, onPrev }: { preferences: string[]; onPrev: () => void }) {
    const getMessage = () => {
        if (preferences.length === 0) {
            return "You're all set! Get ready for a personalized experience.";
        }

        const messages: { [key: string]: string } = {
            "Health & Wellness": "We'll provide tips on how to stay healthy and make smarter choices.",
            "Saving Money": "You'll get AI-powered recommendations to maximize your savings.",
            "Effortless Grocery Planning": "We’ll automate your grocery lists based on your needs.",
            "Nutritional Guidance": "We’ll suggest the best meal plans to match your dietary goals.",
            "AI-Powered Recommendations": "Enjoy AI-powered insights that optimize your lifestyle.",
        };

        // Generate a personalized message combining selected preferences
        return preferences.map((pref) => messages[pref]).join(" ");
    };

    return (
        <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
            <motion.div
                animate={{ opacity: [0.2, 1, 0.2] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute w-24 h-24 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
            />
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center p-6 max-w-lg"
            >
                <h1 className="text-3xl font-bold text-white">Your Personalized Experience</h1>
                <p className="text-lg text-gray-300 mt-3">{getMessage()}</p>

                <button
                    onClick={() => window.location.href = '/dashboard'}
                    className="mt-6 px-6 py-3 bg-white bg-opacity-20 backdrop-filter backdrop-blur-lg text-white text-lg font-semibold rounded-lg shadow-md transition-all hover:bg-opacity-30"
                >
                    Proceed to Dashboard
                </button>

                <div className="mt-4">
                    <button onClick={onPrev} className="text-gray-400 hover:text-white">
                        Back
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
