"use client";

import React, { useState, useEffect, useRef,  } from "react";
import { motion, animate, AnimatePresence } from "framer-motion";
import { Twitter, Share2, CheckCircle, Gift } from "lucide-react"; // Added Icons

// Optional: For confetti
import Confetti from 'react-confetti';
import { useWindowSize } from '@uidotdev/usehooks';

interface SocialPromoProps {
  followLink: string;
  shareUrl: string;
  followPoints?: number;
  sharePoints?: number;
}

// Animated Points Component (could be a shared utility)
function AnimatedPoints({ points }: { points: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (points > 0 && ref.current) {
      const controls = animate(0, points, {
        duration: 1,
        onUpdate(value) {
          if (ref.current) ref.current.textContent = `+${Math.round(value)}`;
        }
      });
      return () => controls.stop();
    }
  }, [points]);
  return <span ref={ref}></span>;
}


export default function SocialPromo({
  followLink,
  shareUrl,
  followPoints = 50,
  sharePoints = 50,
}: SocialPromoProps) {
  const [hasFollowed, setHasFollowed] = useState(false);
  const [hasShared, setHasShared] = useState(false); // Track sharing state
  const [followLoading, setFollowLoading] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [awardedPoints, setAwardedPoints] = useState<number>(0);
  const [showConfetti, setShowConfetti] = useState(false);

  const { width, height } = useWindowSize(); // For confetti

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 4000); // Confetti duration
  };

  const handleFollow = async () => {
    if (hasFollowed) return;
    setFollowLoading(true);
    setMessage(null); setAwardedPoints(0);
    try {
      window.open(followLink, "_blank");
      // Simulate API call for awarding points
      // Replace with actual API: const res = await fetch("/promo/follow", { method: "POST", credentials: "include" });
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate delay
      const json = { awarded: followPoints }; // Mock response

      if (json.awarded) {
        setHasFollowed(true);
        setAwardedPoints(json.awarded);
        setMessage(`Points for following!`);
        triggerConfetti();
      } else {
        setMessage("Already earned follow points.");
        setHasFollowed(true); // Mark as followed even if points weren't new
      }
    } catch (err) {
      console.error(err);
      setMessage("Follow failed. Try again.");
    } finally {
      setFollowLoading(false);
      setTimeout(() => { setMessage(null); setAwardedPoints(0); }, 4000);
    }
  };

  const handleShare = async () => {
    if (hasShared) return; // Prevent re-sharing for points if already shared
    setShareLoading(true);
    setMessage(null); setAwardedPoints(0);
    try {
      if (navigator.share) {
        await navigator.share({ title: "Check this out!", text: "Amazing savings await!", url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert("Link copied! Share it with your friends to earn points.");
      }
      // Simulate API call
      // Replace with actual API: const res = await fetch("/promo/share", { method: "POST", credentials: "include" });
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate delay
      const json = { awarded: sharePoints }; // Mock response

      if (json.awarded) {
        setHasShared(true); // Mark as shared
        setAwardedPoints(json.awarded);
        setMessage(`Points for sharing!`);
        triggerConfetti();
      } else {
        setMessage("Already earned share points.");
        setHasShared(true); // Mark as shared
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setMessage("Share cancelled.");
      } else {
        console.error(err);
        setMessage("Share failed. Try again.");
      }
    } finally {
      setShareLoading(false);
      setTimeout(() => { setMessage(null); setAwardedPoints(0); }, 4000);
    }
  };

  const cardVariants = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 100, damping: 15, delay: 0.1 } },
    hover: { scale: 1.03, boxShadow: "0px 10px 30px -5px rgba(0, 128, 128, 0.3)" } // Tealish shadow
  };

  const buttonVariants = {
      hover: { scale: 1.05, y: -2, transition: { type: "spring", stiffness: 300 } },
      tap: { scale: 0.95 }
  };

  return (
    <div className="space-y-6 w-full max-w-sm mx-auto"> {/* Centered and max-width */}
      {showConfetti && width && height && <Confetti width={width} height={height} recycle={false} numberOfPieces={300} />}
      
      {/* Success Message with Animated Points */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", stiffness:150, damping:15 }}
            className="bg-gradient-to-r from-emerald-500 to-green-500 text-white p-4 rounded-xl shadow-lg text-center font-medium text-sm"
          >
            <div className="flex items-center justify-center gap-2">
              {awardedPoints > 0 ? <Gift size={20}/> : <CheckCircle size={20} />}
              <span>{message}</span>
              {awardedPoints > 0 && <AnimatedPoints points={awardedPoints} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Follow Card */}
      {!hasFollowed && (
        <motion.div
          variants={cardVariants}
          initial="initial"
          animate="animate"
          whileHover="hover"
          className="relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-500 p-6 text-white"
        >
          <div className="text-center space-y-3">
            <Twitter size={40} className="mx-auto opacity-80" />
            <div className="text-4xl font-bold">{followPoints} PTS</div>
            <div className="text-lg font-medium">Follow & Earn</div>
            <p className="text-xs opacity-80">Connect with us on X (Twitter) for instant points!</p>
          </div>
          <motion.button
            variants={buttonVariants}
            whileHover="hover"
            whileTap="tap"
            onClick={handleFollow}
            disabled={followLoading || hasFollowed}
            className={`mt-5 w-full py-3 px-6 font-semibold rounded-lg transition-all duration-200 text-sm
              ${followLoading ? "bg-sky-200 text-sky-700 cursor-wait" 
                             : "bg-white text-sky-600 hover:bg-sky-50"}`}
          >
            {followLoading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
                Connecting...
              </span>
            ) : (
              "Follow Us on X"
            )}
          </motion.button>
        </motion.div>
      )}

      {/* Share Card: Show if followed, or always if independent */}
      {hasFollowed && !hasShared && ( // Only show share card if followed and not yet shared
        <motion.div
          variants={cardVariants}
          initial="initial"
          animate="animate"
          whileHover="hover"
          className="relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 p-6 text-white"
        >
          <div className="text-center space-y-3">
            <Share2 size={40} className="mx-auto opacity-80" />
            <div className="text-4xl font-bold">{sharePoints} PTS</div>
            <div className="text-lg font-medium">Share & Boost</div>
            <p className="text-xs opacity-80">Spread the word with friends and earn more!</p>
          </div>
          <motion.button
            variants={buttonVariants}
            whileHover="hover"
            whileTap="tap"
            onClick={handleShare}
            disabled={shareLoading || hasShared}
            className={`mt-5 w-full py-3 px-6 font-semibold rounded-lg transition-all duration-200 text-sm
              ${shareLoading ? "bg-green-200 text-green-700 cursor-wait" 
                            : "bg-white text-green-600 hover:bg-green-50"}`}
          >
            {shareLoading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                Sharing...
              </span>
            ) : (
              "Share Now"
            )}
          </motion.button>
        </motion.div>
      )}

      {/* Progress Indicator - simplified or enhanced */}
      {(hasFollowed || hasShared) && (
        <div className="flex items-center justify-center space-x-2 pt-2">
          <motion.div 
            className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasFollowed ? "bg-sky-500" : "bg-gray-300 dark:bg-gray-600"}`}
            animate={{ scale: hasFollowed ? [1, 1.2, 1] : 1}}
            transition={{ duration: 0.5, repeat: hasFollowed ? Infinity : 0 }}
          ></motion.div>
          <div className={`w-10 h-1 rounded-full transition-colors duration-500 ${hasFollowed && hasShared ? "bg-gradient-to-r from-sky-500 to-green-500" : (hasFollowed ? "bg-sky-400" : "bg-gray-200 dark:bg-gray-700")}`}></div>
          <motion.div 
            className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasShared ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"}`}
            animate={{ scale: hasShared ? [1, 1.2, 1] : 1}}
            transition={{ duration: 0.5, repeat: hasShared ? Infinity : 0 }}
          ></motion.div>
        </div>
      )}
    </div>
  );
}