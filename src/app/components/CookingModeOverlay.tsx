import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Check, Timer, Share2 } from 'lucide-react';
import ImageUploadButton from '../nutrition_dashboard/ImageUploadButton'; // Adjust path if needed

interface CookingModeOverlayProps {
    mealName: string;
    instructions: string[];
    onClose: () => void;
    onModalClose?: () => void; // The modal's main close fn
    // Props for completion screen
    mealId: string;
    session: any;
    onMealImageUpdate: (mealId: string, newImageUrl: string) => void;
    onShare: () => void;
    isUploading: boolean;
    setIsUploading: (isLoading: boolean) => void;
}

const CookingModeOverlay: React.FC<CookingModeOverlayProps> = ({
    mealName,
    instructions,
    onClose,
    onModalClose,
    mealId,
    session,
    onMealImageUpdate,
    onShare,
    isUploading,
    setIsUploading
}) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [cookingTimer, setCookingTimer] = useState(0);
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [isComplete, setIsComplete] = useState(false);
    const totalSteps = instructions.length;

    // Timer logic
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isTimerRunning && cookingTimer > 0) {
            interval = setInterval(() => {
                setCookingTimer(time => time - 1);
            }, 1000);
        } else if (isTimerRunning && cookingTimer === 0) {
            setIsTimerRunning(false);
            // Optional: Add a sound/notification
        }
        return () => clearInterval(interval);
    }, [isTimerRunning, cookingTimer]);

    // Keep screen awake
    useEffect(() => {
        if ((window as any).KeepAwake) {
            (window as any).KeepAwake.keepAwake();
            return () => (window as any).KeepAwake.allowSleep();
        }
    }, []);

    const startTimer = (minutes: number) => {
        setCookingTimer(minutes * 60);
        setIsTimerRunning(true);
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const nextStep = () => {
        if (currentStep < totalSteps - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            setIsComplete(true);
        }
    };
    
    const prevStep = () => setCurrentStep(prev => Math.max(0, prev - 1));

    // Handle closing the overlay *and* the modal if it exists
    const handleCloseAll = () => {
        if (onModalClose) {
            onModalClose();
        } else {
            onClose();
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white z-50 flex flex-col p-4 md:p-8"
        >
            {/* Header */}
            <div className="flex justify-between items-center mb-6 flex-shrink-0">
                <h2 className="text-xl font-bold text-gray-800 truncate pr-4">{mealName}</h2>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 transition-colors z-10">
                    <X size={24} className="text-slate-500" />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 flex flex-col min-h-0">
                {!isComplete ? (
                    /* --- COOKING STEPS --- */
                    <motion.div 
                        key="cooking" 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        className="flex flex-col h-full"
                    >
                        <div className="flex-1 flex flex-col justify-center">
                            <div className="text-center mb-8">
                                <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 mb-8">
                                    Step {currentStep + 1} of {totalSteps}
                                </div>
                                <motion.div key={currentStep} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl mx-auto">
                                    <p className="text-3xl md:text-4xl font-light text-slate-800 leading-relaxed px-2">
                                        {instructions[currentStep]}
                                    </p>
                                </motion.div>
                            </div>
                            <div className="text-center mb-8">
                                {cookingTimer > 0 ? (
                                    <div className="inline-flex items-center gap-3 px-6 py-3 bg-orange-50 border border-orange-200 rounded-2xl">
                                        <Timer size={18} className="text-orange-600" />
                                        <span className="text-2xl font-light text-orange-700">{formatTime(cookingTimer)}</span>
                                        <button onClick={() => { setIsTimerRunning(false); setCookingTimer(0); }} className="text-orange-600 hover:text-orange-700">
                                            <X size={16} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex justify-center gap-3 flex-wrap">
                                        {[5, 10, 15, 20].map((minutes) => (
                                            <button key={minutes} onClick={() => startTimer(minutes)} className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-sm transition-colors">
                                                {minutes} min timer
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="mt-auto flex-shrink-0">
                            <div className="mb-6">
                                <div className="w-full bg-slate-100 rounded-full h-2.5">
                                    <motion.div 
                                        className="h-2.5 bg-slate-800 rounded-full" 
                                        animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }} 
                                        transition={{ duration: 0.3 }} 
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <button onClick={prevStep} disabled={currentStep === 0} className="px-8 py-4 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-30 hover:bg-slate-50 transition-colors font-semibold">
                                    Previous
                                </button>
                                <button onClick={nextStep} className="flex-1 py-4 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors font-semibold">
                                    {currentStep === totalSteps - 1 ? 'Finish' : 'Next'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    /* --- COMPLETION SCREEN --- */
                    <motion.div 
                        key="complete" 
                        initial={{ opacity: 0, scale: 0.95 }} 
                        animate={{ opacity: 1, scale: 1 }} 
                        className="p-8 flex flex-col items-center justify-center text-center h-full"
                    >
                        <div className="w-24 h-24 mb-6 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                            <Check size={48} className="text-green-600" />
                        </div>
                        <h3 className="text-4xl font-light text-slate-800 mb-4">Beautiful work!</h3>
                        <p className="text-slate-600 mb-8 max-w-md mx-auto">You've created something wonderful. Why not share a photo of your masterpiece?</p>
                        {mealId && session && (
                            <div className="mb-8">
                                <ImageUploadButton 
                                    mealId={mealId} 
                                    onUploadSuccess={(newImageUrl) => onMealImageUpdate(mealId, newImageUrl)} 
                                    isLoading={isUploading} 
                                    setIsLoading={setIsUploading} 
                                    variant="modal" 
                                />
                            </div>
                        )}
                        <button 
                            onClick={onShare} 
                            className="mt-4 flex items-center justify-center gap-2 text-blue-600 font-semibold hover:bg-blue-50 py-2 px-4 rounded-lg transition-colors"
                        >
                            <Share2 size={16} /> Share to Socials
                        </button>
                        <button 
                            onClick={handleCloseAll} // Use the function that can close the modal too
                            className="mt-12 px-8 py-4 bg-slate-800 text-white rounded-2xl hover:bg-slate-700 transition-colors font-semibold"
                        >
                            Finish
                        </button>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
};

export default CookingModeOverlay;