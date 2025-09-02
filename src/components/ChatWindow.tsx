"use client";

import React, { useState, useRef, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2, MessageSquare, LifeBuoy, CheckCircle, PlusCircle } from "lucide-react";
import { useChat } from "@/contexts/ChatContext";
import { supabase } from "@/lib/supabaseClient";
import toast from 'react-hot-toast';

// Define the Meal interface to match the AI's output
interface Meal {
  id?: string;
  name: string;
  image?: string;
  ingredients: { name: string; amount?: string }[];
  instructions: string[];
  cookTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
}

// --- Support Form (No Changes Needed) ---
const SupportForm = ({ onClose }: { onClose: () => void }) => {
  // ... your existing support form code ...
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSubmitStatus('success');
      setTimeout(() => {
        onClose();
        setSubmitStatus(null);
      }, 2000);
    } catch (error) {
      console.error("Support form error:", error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitStatus === 'success') {
    return (
      <div className="text-center p-8 flex flex-col items-center justify-center h-full">
        <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
        <h3 className="font-bold text-white">Submitted!</h3>
        <p className="text-sm text-gray-400">Our team will get back to you shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4">
      <p className="text-sm text-gray-400">Need help? Fill out the form below and our team will get back to you.</p>
      <div><input type="text" placeholder="Your Name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500" /></div>
      <div><input type="email" placeholder="Your Email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500" /></div>
      <div><textarea placeholder="How can we help?" required value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} rows={4} className="w-full bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"></textarea></div>
      <button type="submit" disabled={isSubmitting} className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center">
        {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Submit Request'}
      </button>
      {submitStatus === 'error' && <p className="text-xs text-red-400 text-center">Failed to send. Please try again.</p>}
    </form>
  );
};

// --- Recipe Card Component (New) ---
const RecipeCard = ({ recipe, onSave }: { recipe: Meal; onSave: (recipe: Meal) => void }) => (
  <div className="bg-gray-700/60 rounded-2xl rounded-bl-lg p-4 max-w-xs md:max-w-sm">
    <h4 className="font-bold text-white mb-2">{recipe.name}</h4>
    <p className="text-sm text-gray-300 mb-2 line-clamp-2">
      {recipe.ingredients.map(ing => ing.name).join(', ')}
    </p>
    <div className="flex gap-4 text-xs text-gray-400 mb-4">
      {recipe.cookTime && <span>{recipe.cookTime} min</span>}
      {recipe.servings && <span>{recipe.servings} servings</span>}
    </div>
    <button
      onClick={() => onSave(recipe)}
      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-colors"
    >
      <PlusCircle size={16} /> Save to Cookbook
    </button>
  </div>
);


const ChatView = () => {
  const { chatHistory, handleChatSubmit, isLoading, refreshCookbook } = useChat();
  const [chatInput, setChatInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (chatInput.trim()) {
      handleChatSubmit(chatInput);
      setChatInput("");
    }
  };

  const handleSaveRecipe = async (recipe: Meal) => {
    const toastId = toast.loading("Saving to cookbook...");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      // FIX: Changed 'author_id' to 'user_id' to match your table schema.
      const { error } = await supabase
        .from('meals')
        .insert({
          name: recipe.name,
          ingredients: recipe.ingredients,
          instructions: recipe.instructions,
          cookingTime: recipe.cookTime, // Note: Your table has 'cookingTime', you may need to adjust this
          servings: recipe.servings,
          difficulty: recipe.difficulty,
          calories: recipe.calories,
          protein: recipe.protein,
          carbs: recipe.carbs,
          fats: recipe.fats,
          user_id: user.id, // This now correctly uses your 'user_id' column
        })
        .select()
        .single();

      if (error) throw error;
      
      toast.success(`${recipe.name} saved!`, { id: toastId });

      if (refreshCookbook) {
        refreshCookbook();
      }

    } catch (error: any) {
      toast.error(`Failed to save: ${error.message}`, { id: toastId });
      console.error(error);
    }
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={messagesEndRef}>
        {chatHistory.map((msg, index) => (
          <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex-shrink-0"></div>
            )}
            {/* Check if the message contains a recipe object */}
            {msg.recipe ? (
              <RecipeCard recipe={msg.recipe as Meal} onSave={handleSaveRecipe} />
            ) : (
              <div className={`max-w-xs md:max-w-sm px-4 py-2 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-lg' : 'bg-gray-700/60 text-gray-200 rounded-bl-lg'}`}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            )}
          </motion.div>
        ))}
        {isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-end gap-2 justify-start">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex-shrink-0"></div>
            <div className="px-4 py-3 bg-gray-700/60 rounded-2xl rounded-bl-lg">
              <Loader2 size={20} className="animate-spin text-gray-400" />
            </div>
          </motion.div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="p-4 border-t border-white/10">
        <div className="flex space-x-2">
          <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask me anything..." className="flex-1 bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button type="submit" disabled={isLoading || !chatInput.trim()} className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center w-12 disabled:bg-gray-500">
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
          </button>
        </div>
      </form>
    </>
  );
};

// Main Responsive Chat Widget
export default function ChatWidget() {
  const { isChatOpen, toggleChat } = useChat();
  const [view, setView] = useState<'chat' | 'support'>('chat');

  return (
    <>
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-50 flex flex-col bg-gray-900 shadow-2xl border border-white/10
                       md:inset-auto md:bottom-8 md:right-8 md:w-[440px] md:max-h-[70vh] md:rounded-2xl"
          >
            <header className="bg-black/30 p-4 flex items-center justify-between border-b border-white/10 flex-shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <h3 className="text-lg font-semibold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  {view === 'chat' ? 'AI Assistant' : 'Support Center'}
                </h3>
              </div>
              <button onClick={toggleChat} className="text-gray-400 hover:text-white transition-colors"><X size={20} /></button>
            </header>

            <main className="flex-1 flex flex-col min-h-0">
              {view === 'chat' ? <ChatView /> : <SupportForm onClose={toggleChat} />}
            </main>

            {view === 'support' || (
               <footer className="p-2 border-t border-white/10 bg-black/20 grid grid-cols-2 gap-2 flex-shrink-0">
                <button onClick={() => setView('chat')} className={`py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${view === 'chat' ? 'bg-blue-500/20 text-blue-300' : 'text-gray-400 hover:bg-white/5'}`}>
                  <MessageSquare size={16} /> AI Chat
                </button>
                <button onClick={() => setView('support')} className={`py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${view === 'support' ? 'bg-purple-500/20 text-purple-300' : 'text-gray-400 hover:bg-white/5'}`}>
                  <LifeBuoy size={16} /> Support
                </button>
              </footer>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={toggleChat}
        className={`fixed bottom-20 right-2 z-40 md:bottom-8 md:right-8 w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-full shadow-xl flex items-center justify-center`}
      >
        {isChatOpen ? <X size={20} /> : <MessageSquare size={20} />}
      </motion.button>
    </>
  );
}