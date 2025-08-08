import { MessageSquare, ShoppingCart, Award, Home } from 'lucide-react';

export default function BottomNav() {
  return (
    // This entire bar is fixed to the bottom and only visible on mobile screens
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-t z-50">
      <div className="flex justify-around items-center h-16">
        <a href="/dashboard" className="flex flex-col items-center text-gray-600 hover:text-emerald-500">
          <Home size={24} />
          <span className="text-xs mt-1">Home</span>
        </a>
        <a href="/rewards" className="flex flex-col items-center text-gray-600 hover:text-emerald-500">
          <Award size={24} />
          <span className="text-xs mt-1">Rewards</span>
        </a>
        {/* Your AI Assistant Icon */}
        <button className="flex flex-col items-center text-gray-600 hover:text-emerald-500">
          <MessageSquare size={24} />
          <span className="text-xs mt-1">Assistant</span>
        </button>
        {/* Your Cart Icon */}
        <button className="flex flex-col items-center text-gray-600 hover:text-emerald-500">
          <ShoppingCart size={24} />
          <span className="text-xs mt-1">Cart</span>
        </button>
      </div>
    </nav>
  );
}