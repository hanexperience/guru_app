import React from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';

interface RecipeInstructionsProps {
    instructions: string[];
    onStartCooking: () => void;
}

const RecipeInstructions: React.FC<RecipeInstructionsProps> = ({ instructions, onStartCooking }) => {
    return (
        <section>
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-3xl font-bold text-gray-800">Instructions</h3>
                <motion.button 
                    whileHover={{ scale: 1.05 }} 
                    whileTap={{ scale: 0.95 }} 
                    onClick={onStartCooking} 
                    className="py-2 px-4 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 flex items-center gap-2 text-sm"
                >
                    <Play size={16} /> Start Cooking
                </motion.button>
            </div>

            <div className="space-y-6">
                {instructions.map((step, index) => (
                    <motion.div 
                        key={index} 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-start gap-4"
                    >
                        <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-800 text-white rounded-full font-bold text-sm mt-1">
                            {index + 1}
                        </div>
                        <p className="flex-1 text-gray-700 leading-relaxed text-base">
                            {step}
                        </p>
                    </motion.div>
                ))}
            </div>
        </section>
    );
};

export default RecipeInstructions;