"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { API_URL } from '@/lib/config';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatContextType {
  isChatOpen: boolean;
  toggleChat: () => void;
  chatHistory: Message[];
  handleChatSubmit: (query: string) => Promise<void>;
  isLoading: boolean;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<Message[]>([
    {
      role: 'assistant',
      content: "👋 Hi! I'm your AI assistant. I can help you with meal planning, groceries, and more. What would you like to know?"
    }
  ]);

  const toggleChat = () => setIsChatOpen(prev => !prev);

  const handleChatSubmit = async (query: string) => {
    if (!query.trim()) return;
    
    const newUserMessage: Message = { role: 'user', content: query };
    setChatHistory(prev => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("User not authenticated");

      const response = await fetch(`${API_URL}/ai_assistant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI assistant failed.");

      const assistantMessage: Message = { role: 'assistant', content: data.reply };
      setChatHistory(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage: Message = { role: 'assistant', content: "Sorry, I couldn't get a response. Please try again." };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ChatContext.Provider value={{ isChatOpen, toggleChat, chatHistory, handleChatSubmit, isLoading }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};