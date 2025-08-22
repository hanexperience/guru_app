import React from 'react';

// 1. Updated interface to include the 'image' property
interface Meal {
  name: string;
  image?: string; // The meal's image URL
}

interface Props {
  meal: Meal;
}

const ShareableMealCard = React.forwardRef<HTMLDivElement, Props>(({ meal }, ref) => {
  if (!meal) return null;

  return (
    // 2. New container, designed as a 512x512px square for social media
    <div
      ref={ref}
      className="relative w-[512px] h-[512px] bg-gray-800 overflow-hidden text-white font-sans shadow-2xl"
    >
      {/* 3. Background image of the meal */}
      {meal.image ? (
        <img
          src={meal.image}
          alt={meal.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        // Fallback gradient if the meal has no image
        <div className="absolute inset-0 bg-gradient-to-br from-purple-600 to-orange-500"></div>
      )}

      {/* 4. Gradient overlay to make the text readable */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

      {/* 5. Content container */}
      <div className="relative z-10 h-full flex flex-col p-10">
        <div className="mt-auto">
          {/* 6. The large, prominent meal name */}
          <h1 className="text-5xl font-extrabold leading-tight drop-shadow-lg mb-4">
            {meal.name}
          </h1>

          {/* 7. The "Created on Covered" branding footer */}
          <p className="font-semibold text-lg opacity-90 drop-shadow-md">
            Powered by Covered
          </p>
        </div>
      </div>
    </div>
  );
});

ShareableMealCard.displayName = 'ShareableMealCard';

export default ShareableMealCard;