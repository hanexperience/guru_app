"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Utensils, Clock, AlertTriangle, Award } from 'lucide-react';
import toast from 'react-hot-toast';

const cuisineOptions = ["Italian", "Mexican", "Chinese", "Indian", "Japanese", "Thai", "Mediterranean", "None"];
const timeOptions = ["Under 15 mins", "15-30 mins", "30-60 mins", "60+ mins"];
const allergyOptions = ["None", "Gluten", "Dairy", "Nuts", "Shellfish", "Soy"];

interface Props {
    isOpen: boolean;
    onClose: () => void;
    session: any;
    currentUserProfile: any; // Pass the full user profile
    onSave: (updatedProfile: any) => void;
}

export default function GoalsAndPreferencesModal({ isOpen, onClose, session, currentUserProfile, onSave }: Props) {
    const [goals, setGoals] = useState({
        target_calories: '',
        target_protein: '',
        target_carbs: '',
        target_fats: '',
    });
    const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
    const [selectedTime, setSelectedTime] = useState<string>("");
    const [selectedAllergies, setSelectedAllergies] = useState<string[]>([]);

useEffect(() => {
    if (currentUserProfile) {
        setGoals({
            target_calories: currentUserProfile.target_calories || '',
            target_protein: currentUserProfile.target_protein || '',
            target_carbs: currentUserProfile.target_carbs || '',
            target_fats: currentUserProfile.target_fats || '',
        });

        // FIX: More robustly handle cuisines, which might be a JSON string or an array
        let cuisines = [];
        if (Array.isArray(currentUserProfile.meal_preferences)) {
            cuisines = currentUserProfile.meal_preferences;
        } else if (typeof currentUserProfile.meal_preferences === 'string') {
            try {
                const parsed = JSON.parse(currentUserProfile.meal_preferences);
                if (Array.isArray(parsed)) {
                    cuisines = parsed;
                }
            } catch (e) {
                // Ignore if it's not valid JSON
            }
        }
        setSelectedCuisines(cuisines);

        setSelectedTime(currentUserProfile.cooking_time || "");

        // FIX: More robustly handle allergies, which might be a JSON string or an array
        let allergies = [];
        if (Array.isArray(currentUserProfile.food_allergies)) {
            allergies = currentUserProfile.food_allergies;
        } else if (typeof currentUserProfile.food_allergies === 'string') {
            try {
                const parsed = JSON.parse(currentUserProfile.food_allergies);
                if (Array.isArray(parsed)) {
                    allergies = parsed;
                }
            } catch (e) {
                // Ignore if it's not valid JSON
            }
        }
        setSelectedAllergies(allergies);
    }
}, [currentUserProfile, isOpen]);
    const handleGoalChange = (e) => {
        const { name, value } = e.target;
        setGoals(prev => ({ ...prev, [name]: value }));
    };

    const handleCuisineSelect = (cuisine: string) => {
        if (cuisine === "None") {
            setSelectedCuisines(["None"]);
            return;
        }
        setSelectedCuisines(prev => {
            // FIX: Defensively ensure `prev` is an array before filtering
            const newCuisines = Array.isArray(prev) ? prev.filter(c => c !== "None") : [];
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
            // FIX: Defensively ensure `prev` is an array before filtering
            const newAllergies = Array.isArray(prev) ? prev.filter(a => a !== "None") : [];
            if (newAllergies.includes(allergy)) {
                return newAllergies.filter(a => a !== allergy);
            }
            return [...newAllergies, allergy];
        });
    };

    const handleSave = async () => {
        const payload = {
            calories: goals.target_calories || null,
            protein: goals.target_protein || null,
            carbs: goals.target_carbs || null,
            fats: goals.target_fats || null,
            meal_preferences: selectedCuisines,
            cooking_time: selectedTime,
            food_allergies: selectedAllergies,
        };

        const toastId = toast.loading('Saving preferences...');
        try {
            const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/update-user-nutrition-profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('Failed to save preferences.');
            const { user: updatedProfile } = await res.json();
            toast.success('Preferences saved!', { id: toastId });
            onSave(updatedProfile); // Pass the full updated profile back
        } catch (error) {
            toast.error('Could not save preferences.', { id: toastId });
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    // --- FIX: Adjust padding for smaller screens ---
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.9, y: 20 }}
                        // --- FIX: Adjust width, padding, and make main container a flex column ---
                        className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 md:p-8 text-gray-800 max-h-[90vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div>
                            {/* --- FIX: Make title text responsive --- */}
                            <h2 className="text-2xl md:text-3xl font-bold mb-2">Goals & Preferences</h2>
                            {/* --- FIX: Adjust bottom margin --- */}
                            <p className="text-gray-500 mb-6 md:mb-8">Fine-tune your nutritional targets and meal preferences.</p>
                        </div>
                        
                        {/* --- FIX: Make this div scrollable on mobile --- */}
                        <div className="space-y-8 overflow-y-auto pr-2 -mr-2">
                            {/* Nutritional Goals */}
                            <div>
                                <h3 className="text-xl font-semibold flex items-center gap-2 mb-4 text-gray-700"><Award size={22} /> Nutritional Goals (per day)</h3>
                                {/* This grid is already responsive, which is great! */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Calories (kcal)</label>
                                        <input type="number" name="target_calories" value={goals.target_calories} onChange={handleGoalChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 2000" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Protein (g)</label>
                                        <input type="number" name="target_protein" value={goals.target_protein} onChange={handleGoalChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 150" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Carbs (g)</label>
                                        <input type="number" name="target_carbs" value={goals.target_carbs} onChange={handleGoalChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 250" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-600">Fats (g)</label>
                                        <input type="number" name="target_fats" value={goals.target_fats} onChange={handleGoalChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 70" />
                                    </div>
                                </div>
                            </div>
                            
                            <hr />

                            {/* Meal Preferences */}
                            <div>
                                <h3 className="text-xl font-semibold flex items-center gap-2 mb-4 text-gray-700"><Utensils size={22} /> Meal Preferences</h3>
                                <div className="space-y-6">
                                    <div>
                                        <label className="text-md font-semibold flex items-center gap-2 mb-3">Cuisines you enjoy:</label>
                                        <div className="flex flex-wrap gap-2">
                                            {cuisineOptions.map(cuisine => (
                                                <button key={cuisine} onClick={() => handleCuisineSelect(cuisine)} className={`px-4 py-2 text-sm font-medium rounded-full border-2 transition-colors ${selectedCuisines.includes(cuisine) ? 'bg-blue-500 text-white border-blue-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{cuisine}</button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-md font-semibold flex items-center gap-2 mb-3">Time for cooking:</label>
                                        <div className="flex flex-wrap gap-2">
                                            {timeOptions.map(time => (
                                                <button key={time} onClick={() => setSelectedTime(time)} className={`px-4 py-2 text-sm font-medium rounded-full border-2 transition-colors ${selectedTime === time ? 'bg-green-500 text-white border-green-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{time}</button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-md font-semibold flex items-center gap-2 mb-3">Food allergies:</label>
                                        <div className="flex flex-wrap gap-2">
                                            {allergyOptions.map(allergy => (
                                                <button key={allergy} onClick={() => handleAllergySelect(allergy)} className={`px-4 py-2 text-sm font-medium rounded-full border-2 transition-colors ${selectedAllergies.includes(allergy) ? 'bg-red-500 text-white border-red-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{allergy}</button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* --- FIX: Make footer buttons stack on mobile --- */}
                        <div className="mt-10 pt-6 border-t flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                            <button onClick={onClose} className="w-full sm:w-auto px-6 py-3 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200 font-semibold text-center">Cancel</button>
                            <button onClick={handleSave} className="w-full sm:w-auto px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold flex items-center justify-center gap-2"><Check size={18}/> Save Preferences</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}