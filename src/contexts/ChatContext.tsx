// src/contexts/ChatContext.tsx

import React, { createContext, useState, useContext, ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';

// Define the Meal type so TypeScript knows what a recipe looks like
interface Meal {
  id?: string;
  name: string;
  image?: string;
  ingredients: { name: string; amount?: string }[];
  instructions: string[];
  cookTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content?: string;
  recipe?: Meal; // Use the Meal type
  link?: {
    text: string;
    href: string;
  };
}

// Update the context's type definition
interface ChatContextType {
  isChatOpen: boolean;
  toggleChat: () => void;
  chatHistory: ChatMessage[];
  handleChatSubmit: (query: string) => void;
  addAssistantMessage: (message: ChatMessage) => void;
  isLoading: boolean;
  setRefreshCookbook: (fn: () => void) => void;
  refreshCookbook?: () => void;
  // --- ADD THESE TO CONTROL THE MODAL ---
  isCookingModalOpen: boolean;
  cookingModalMeal: Meal | null;
  openCookingModal: (meal: Meal) => void;
  closeCookingModal: () => void;
  // ------------------------------------
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshCookbook, setRefreshCookbook] = useState<(() => void) | undefined>(undefined);

  // --- ADD STATE FOR THE MODAL ---
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);
  const [cookingModalMeal, setCookingModalMeal] = useState<Meal | null>(null);
  // --------------------------------

  const toggleChat = () => setIsChatOpen(!isChatOpen);

  const addAssistantMessage = (message: ChatMessage) => {
    const assistantMessage = { ...message, role: 'assistant' as const };
    setChatHistory(prev => [...prev, assistantMessage]);
  };

  // --- ADD FUNCTIONS TO CONTROL THE MODAL ---
  const openCookingModal = (meal: Meal) => {
    setCookingModalMeal(meal);
    setIsCookingModalOpen(true);
  };

  const closeCookingModal = () => {
    setIsCookingModalOpen(false);
    setCookingModalMeal(null);
  };
  // ----------------------------------------

  const handleChatSubmit = async (query: string) => {
    // This function doesn't need to change
    setIsLoading(true);
    const userMessage: ChatMessage = { role: 'user', content: query };
    setChatHistory(prev => [...prev, userMessage]);
    try {
      const { data, error } = await supabase.functions.invoke('ai_assistant', { body: { query } });
      if (error) throw error;
      const assistantMessage: ChatMessage = { role: 'assistant', content: data.reply, recipe: data.recipe };
      setChatHistory(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      const errorMessage: ChatMessage = { role: 'assistant', content: `Sorry, I ran into an error: ${error.message}` };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ChatContext.Provider value={{
      isChatOpen,
      toggleChat,
      chatHistory,
      handleChatSubmit,
      addAssistantMessage,
      isLoading,
      setRefreshCookbook,
      refreshCookbook,
      // --- EXPOSE THE NEW MODAL CONTROLS ---
      isCookingModalOpen,
      cookingModalMeal,
      openCookingModal,
      closeCookingModal,
      // -------------------------------------
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) throw new Error('useChat must be used within a ChatProvider');
  return context;
};