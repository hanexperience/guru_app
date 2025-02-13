"use client";
import { motion } from "framer-motion";

export default function StepThree({
    onNext,
    onPrev,
    setPreferences,
    preferences,
}: {
    onNext: () => void;
    onPrev: () => void;
    setPreferences: (prefs: string[]) => void;
    preferences: string[];
}) {
    const options = [
        "Health & Wellness",
        "Saving Money",
        "Effortless Grocery Planning",
        "Nutritional Guidance",
        "AI-Powered Recommendations",
    ];

    const togglePreference = (pref: string) => {
        const updatedPreferences = preferences.includes(pref)
            ? preferences.filter((p) => p !== pref)
            : [...preferences, pref];
    
        setPreferences(updatedPreferences);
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
                className="text-center p-6 max-w-lg relative z-10"
            >
                <h1 className="text-3xl font-bold text-white">Let’s personalize your experience</h1>
                <p className="text-lg text-gray-300 mt-3">
                    Select what matters most to you, so we can tailor everything to your needs.
                </p>

                <div className="grid grid-cols-2 gap-3 mt-6">
                    {options.map((option) => (
                        <button
                            key={option}
                            onClick={() => togglePreference(option)}
                            className={`px-4 py-2 rounded-lg border transition-all
                            ${preferences.includes(option) ? "bg-primary text-white" : "border-gray-400 text-gray-300"}`}
                        >
                            {option}
                        </button>
                    ))}
                </div>

                <div className="flex justify-between mt-6">
                    <button onClick={onPrev} className="text-gray-400 hover:text-white">
                        Back
                    </button>
                    <button
                        onClick={onNext}
                        className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-red-500 transition-all"
                    >
                        Next
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
