import React, { createContext, useState, useContext, ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';

// Updated message type to include an optional recipe object
interface ChatMessage {
  role: 'user' | 'assistant';
  content?: string;
  recipe?: any; // This will hold the structured recipe from the AI
}

// Updated context type to include the cookbook refresher
interface ChatContextType {
  isChatOpen: boolean;
  toggleChat: () => void;
  chatHistory: ChatMessage[];
  handleChatSubmit: (query: string) => void;
  isLoading: boolean;
  setRefreshCookbook: (fn: () => void) => void;
  refreshCookbook?: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // State to hold the refresh function passed from the cookbook page
  const [refreshCookbook, setRefreshCookbook] = useState<(() => void) | undefined>(undefined);

  const toggleChat = () => setIsChatOpen(!isChatOpen);

  const handleChatSubmit = async (query: string) => {
    setIsLoading(true);
    const userMessage: ChatMessage = { role: 'user', content: query };
    setChatHistory(prev => [...prev, userMessage]);

    try {
      // FIX: Change 'chat' to 'ai_assistant' to match your function name.
      const { data, error } = await supabase.functions.invoke('ai_assistant', { 
        body: { query } 
      });

      if (error) throw error;
      
      const assistantMessage: ChatMessage = { 
        role: 'assistant', 
        content: data.reply, 
        recipe: data.recipe 
      };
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
      isLoading, 
      setRefreshCookbook,
      refreshCookbook 
    }}>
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