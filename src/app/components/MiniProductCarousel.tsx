"use client";
import React, { useState } from "react";

export interface CarouselItem {
  name: string;
  price: number;
  fuseId: string;
}

interface MiniProductCarouselProps {
  items: CarouselItem[];
}

const MiniProductCarousel: React.FC<MiniProductCarouselProps> = ({ items }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!items.length) return null;

  const currentItem = items[currentIndex];

  return (
    <div className="mt-4 p-2 border rounded text-sm bg-gray-50">
      <strong>Similar:</strong>

      <div className="mt-2">
        <p className="font-semibold truncate">{currentItem.name}</p>
        <p className="text-lg font-bold">${currentItem.price.toFixed(2)}</p>
      </div>

      {items.length > 1 && (
        <div className="mt-2 flex justify-between">
          <button
            onClick={() => setCurrentIndex((prev) => (prev - 1 + items.length) % items.length)}
            className="text-sm text-blue-500 hover:underline"
          >
            ◀ Prev
          </button>
          <span className="text-xs text-gray-400">
            {currentIndex + 1} / {items.length}
          </span>
          <button
            onClick={() => setCurrentIndex((prev) => (prev + 1) % items.length)}
            className="text-sm text-blue-500 hover:underline"
          >
            Next ▶
          </button>
        </div>
      )}
    </div>
  );
};

export default MiniProductCarousel;
