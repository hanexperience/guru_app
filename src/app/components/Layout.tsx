// components/Layout.tsx
import { ReactNode, useState } from "react";
import AnimatedBackground from "./AnimatedBackground";
import NavBar from "./NavBar";
import Sidebar from "./Sidebar";
import ChatWindow from "./ChatWindow";

export default function Layout({ children, activePath }: { children: ReactNode; activePath: string }) {
  const [chatOpen, setChatOpen] = useState(false);
  return (
    <div className="relative min-h-screen overflow-hidden">
      <AnimatedBackground/>
      <NavBar/>
      <div className="flex h-screen pt-16">
        <Sidebar active={activePath}/>
        <main className="flex-1 overflow-y-auto px-4 py-6">
          {children}
        </main>
      </div>
      <button 
        onClick={()=>setChatOpen(true)}
        className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white p-4 rounded-full shadow-lg z-50"
      >
        💬
      </button>
      <ChatWindow isOpen={chatOpen} onClose={()=>setChatOpen(false)} /* … */ />
    </div>
  );
}
