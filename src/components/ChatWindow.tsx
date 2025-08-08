"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader, MessageSquare, LifeBuoy, CheckCircle } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { API_URL } from "@/lib/config";
import { useChat } from "@/contexts/ChatContext"; // Import the useChat hook

const SupportForm = ({ onClose }) => {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`${API_URL}/submit-support-ticket`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify(formData)
      });
      if (!response.ok) throw new Error("Failed to submit ticket.");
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
      <div>
        <input type="text" placeholder="Your Name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500" />
      </div>
      <div>
        <input type="email" placeholder="Your Email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500" />
      </div>
      <div>
        <textarea placeholder="How can we help?" required value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} rows={4} className="w-full bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"></textarea>
      </div>
      <button type="submit" disabled={isSubmitting} className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center">
        {isSubmitting ? <Loader className="animate-spin" size={18} /> : 'Submit Request'}
      </button>
      {submitStatus === 'error' && <p className="text-xs text-red-400 text-center">Failed to send. Please try again.</p>}
    </form>
  );
};

const ChatView = () => {
  const { chatHistory, handleChatSubmit, isLoading } = useChat(); // Get state from context
  const [chatInput, setChatInput] = useState("");
  const chatBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (chatInput.trim()) {
      handleChatSubmit(chatInput);
      setChatInput(""); // Clear input locally
    }
  };

  return (
    <>
      <div className="h-80 overflow-y-auto p-4 space-y-4" ref={chatBoxRef}>
        {chatHistory.map((msg, index) => (
           <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`${msg.role === 'assistant' ? 'bg-blue-500/10' : 'bg-gray-700/20'} rounded-lg p-4 text-sm`}>
             <p className="text-gray-300 whitespace-pre-wrap">{msg.content}</p>
           </motion.div>
        ))}
        {isLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-purple-500/10 rounded-lg p-4 text-sm text-center">
                <p className="text-gray-300">Assistant is typing...</p>
            </motion.div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="p-4 border-t border-white/10">
        <div className="flex space-x-2">
          <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask me anything..." className="flex-1 bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button type="submit" disabled={isLoading || !chatInput.trim()} className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center w-12 disabled:bg-gray-500">
            {isLoading ? <Loader className="animate-spin" size={18} /> : <Send size={18} />}
          </button>
        </div>
      </form>
    </>
  );
};

// FIX: The main component no longer needs to accept any props.
export default function ChatWindow() {
  const { isChatOpen, toggleChat } = useChat(); // It gets everything from the context.
  const [view, setView] = useState<'chat' | 'support'>('chat');

  return (
    <AnimatePresence>
      {isChatOpen && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          className="fixed bottom-24 right-4 w-96 bg-gray-900 rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-50 flex flex-col"
        >
          <header className="bg-black/30 p-4 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <h3 className="text-lg font-semibold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                {view === 'chat' ? 'AI Assistant' : 'Support Center'}
              </h3>
            </div>
            <button onClick={toggleChat} className="text-gray-400 hover:text-white transition-colors"><X size={20} /></button>
          </header>

          <main className="flex-1">
            {view === 'chat' ? <ChatView /> : <SupportForm onClose={toggleChat} />}
          </main>

          <footer className="p-2 border-t border-white/10 bg-black/20 grid grid-cols-2 gap-2">
            <button onClick={() => setView('chat')} className={`py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${view === 'chat' ? 'bg-blue-500/20 text-blue-300' : 'text-gray-400 hover:bg-white/5'}`}>
              <MessageSquare size={16} /> AI Chat
            </button>
            <button onClick={() => setView('support')} className={`py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${view === 'support' ? 'bg-purple-500/20 text-purple-300' : 'text-gray-400 hover:bg-white/5'}`}>
              <LifeBuoy size={16} /> Support
            </button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}