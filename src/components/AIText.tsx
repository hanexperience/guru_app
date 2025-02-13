"use client";
import { useState, useEffect } from "react";

export default function AIText({
  messages,
  onComplete,
}: {
  messages: string[];
  onComplete: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");

  useEffect(() => {
    if (index < messages.length) {
      let i = 0;
      const interval = setInterval(() => {
        if (i <= messages[index].length) {
          setText(messages[index].substring(0, i));
          i++;
        } else {
          clearInterval(interval);
          setTimeout(() => setIndex((prev) => prev + 1), 1000);
        }
      }, 50);
      return () => clearInterval(interval);
    } else {
      setTimeout(onComplete, 1500);
    }
  }, [index, messages, onComplete]); // ✅ Added `onComplete` to dependency array

  return <h1 className="text-xl font-bold">{text}</h1>;
}
