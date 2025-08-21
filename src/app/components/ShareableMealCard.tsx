import React from 'react';

// Define the Meal type to match what you pass from the CookingModal
interface Meal {
  name: string;
  ingredients: { name: string }[];
}

interface Props {
  meal: Meal;
}

const ShareableMealCard = React.forwardRef<HTMLDivElement, Props>(({ meal }, ref) => {
  if (!meal) return null;

  return (
    // This div is the target for our html-to-image library
    // Style it to look great on Instagram, TikTok, etc.
    <div ref={ref} className="w-[375px] h-[667px] bg-gradient-to-br from-orange-400 via-red-500 to-pink-600 p-8 flex flex-col text-white font-sans">
      <div className="mb-4">
        <p className="text-sm uppercase tracking-widest opacity-80">NEW RECIPE</p>
      </div>
      <h1 className="text-5xl font-bold leading-tight mb-6 flex-grow">{meal.name}</h1>
      
      <div className="bg-white/20 backdrop-blur-md p-4 rounded-xl mb-6">
        <h2 className="font-semibold mb-2 text-lg">Key Ingredients:</h2>
        <ul className="list-disc list-inside text-sm space-y-1">
          {meal.ingredients.slice(0, 6).map((ing, index) => (
            <li key={index}>{ing.name}</li>
          ))}
        </ul>
      </div>

      <div className="mt-auto text-center border-t border-white/30 pt-4">
        <p className="font-bold text-xl">Covered</p>
        <p className="text-sm opacity-80">Find the full recipe in the app!</p>
      </div>
    </div>
  );
});

// Add a display name for React DevTools
ShareableMealCard.displayName = 'ShareableMealCard';

export default ShareableMealCard;