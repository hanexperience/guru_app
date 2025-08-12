"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Utensils, Clock, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const cuisineOptions = ["Italian", "Mexican", "Chinese", "Indian", "Japanese", "Thai", "Mediterranean", "None"];
const timeOptions = ["Under 15 mins", "15-30 mins", "30-60 mins", "60+ mins"];
const allergyOptions = ["None", "Gluten", "Dairy", "Nuts", "Shellfish", "Soy"];

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSave: (preferences: any) => Promise<void>;
    session: any;
}

export default function OnboardingModal({ isOpen, onClose, onSave, session }: Props) {
    const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
    const [selectedTime, setSelectedTime] = useState<string>("");
    const [selectedAllergies, setSelectedAllergies] = useState<string[]>([]);

    const handleCuisineSelect = (cuisine: string) => {
        if (cuisine === "None") {
            setSelectedCuisines(["None"]);
            return;
        }
        setSelectedCuisines(prev => {
            const newCuisines = prev.filter(c => c !== "None");
            if (newCuisines.includes(cuisine)) {
                return newCuisines.filter(c => c !== cuisine);
            }
            return [...newCuisines, cuisine];
        });
    };
    
    const handleAllergySelect = (allergy: string) => {
        if (allergy === "None") {
            setSelectedAllergies(["None"]);
            return;
        }
        setSelectedAllergies(prev => {
            const newAllergies = prev.filter(a => a !== "None");
            if (newAllergies.includes(allergy)) {
                return newAllergies.filter(a => a !== allergy);
            }
            return [...newAllergies, allergy];
        });
    };

    const handleSave = async () => {
        const preferences = {
            meal_preferences: selectedCuisines,
            cooking_time: selectedTime,
            food_allergies: selectedAllergies,
        };
        await onSave(preferences);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.9, y: 20 }}
                        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-8 text-gray-800"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="text-3xl font-bold mb-2">Tell Us a Bit More!</h2>
                        <p className="text-gray-500 mb-8">These details will help us create the perfect meal plans for you.</p>
                        
                        <div className="space-y-6">
                            {/* Cuisine Preferences */}
                            <div>
                                <label className="text-lg font-semibold flex items-center gap-2 mb-3"><Utensils size={20} /> What cuisines do you enjoy?</label>
                                <div className="flex flex-wrap gap-2">
                                    {cuisineOptions.map(cuisine => (
                                        <button key={cuisine} onClick={() => handleCuisineSelect(cuisine)} className={`px-4 py-2 text-sm font-medium rounded-full border-2 transition-colors ${selectedCuisines.includes(cuisine) ? 'bg-blue-500 text-white border-blue-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{cuisine}</button>
                                    ))}
                                </div>
                            </div>

                            {/* Cooking Time */}
                            <div>
                                <label className="text-lg font-semibold flex items-center gap-2 mb-3"><Clock size={20} /> How much time do you have for cooking?</label>
                                <div className="flex flex-wrap gap-2">
                                    {timeOptions.map(time => (
                                        <button key={time} onClick={() => setSelectedTime(time)} className={`px-4 py-2 text-sm font-medium rounded-full border-2 transition-colors ${selectedTime === time ? 'bg-green-500 text-white border-green-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{time}</button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Allergies */}
                            <div>
                                <label className="text-lg font-semibold flex items-center gap-2 mb-3"><AlertTriangle size={20} /> Any food allergies?</label>
                                <div className="flex flex-wrap gap-2">
                                    {allergyOptions.map(allergy => (
                                        <button key={allergy} onClick={() => handleAllergySelect(allergy)} className={`px-4 py-2 text-sm font-medium rounded-full border-2 transition-colors ${selectedAllergies.includes(allergy) ? 'bg-red-500 text-white border-red-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{allergy}</button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-10 flex justify-between items-center">
                            <button onClick={onClose} className="px-6 py-2 rounded-lg text-gray-600 hover:bg-gray-100 font-semibold">Skip for now</button>
                            <button onClick={handleSave} className="px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold flex items-center gap-2"><Check size={18}/> Save Preferences</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
