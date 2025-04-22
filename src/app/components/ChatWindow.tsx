import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";  // ✅ Added AnimatePresence here
import { X, Loader, Send } from "lucide-react";

export default function ChatWindow({
  isOpen,
  onClose,
  chatInput,
  setChatInput,
  chatResponse,
  chatLoading,
  handleChatSubmit,
}) {
  const chatBoxRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleChatSubmit();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          className="chat-window"
        >
          <header>
            <h3>AI Assistant</h3>
            <button onClick={onClose}><X size={20} /></button>
          </header>

          <div ref={chatBoxRef}>
            <motion.div>
              <p>Hello, how can I help?</p>
            </motion.div>
            {chatResponse && (
              <motion.div>
                <p>{chatResponse}</p>
              </motion.div>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask me anything..."
            />
            <button type="submit" disabled={chatLoading}>
              {chatLoading ? <Loader size={18} /> : <Send size={18} />}
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
