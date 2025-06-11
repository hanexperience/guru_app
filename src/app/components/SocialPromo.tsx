// components/SocialPromo.tsx
"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, animate, AnimatePresence } from "framer-motion";
import { Twitter, Share2, Instagram, Facebook, Gift, CheckCircle, X, Trophy, Star } from "lucide-react"; // Added Trophy, Star
import Confetti from 'react-confetti';
import { useWindowSize } from '@uidotdev/usehooks';

// Base URL for your Flask endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

type ActionKey = 'followTwitter' | 'shareGeneric' | 'followInstagram' | 'shareFacebook';

interface SocialPromoProps {
  userId: string; // Add userId prop here
  followLinkTwitter: string;
  shareUrl: string;
  followLinkInstagram?: string;
  shareLinkFacebook?: string;
  followPointsTwitter?: number;
  sharePointsGeneric?: number;
  followPointsInstagram?: number;
  sharePointsFacebook?: number;
}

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
  userId, // Destructure userId prop
  followLinkTwitter,
  shareUrl,
  followLinkInstagram,
  shareLinkFacebook,
  followPointsTwitter = 50,
  sharePointsGeneric = 50,
  followPointsInstagram = 50,
  sharePointsFacebook = 50,
}: SocialPromoProps) {
  // persisted state from backend
  const [hasFollowedTwitter, setHasFollowedTwitter] = useState(false);
  const [hasSharedGeneric, setHasSharedGeneric] = useState(false);
  const [hasFollowedInstagram, setHasFollowedInstagram] = useState(false);
  const [hasSharedFacebook, setHasSharedFacebook] = useState(false);

  const [loadingKey, setLoadingKey] = useState<ActionKey | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [awardedPoints, setAwardedPoints] = useState<number>(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const { width, height } = useWindowSize();
  const [statusLoaded, setStatusLoaded] = useState(false);

  // Define gradients for each social media card
  const cardGradients: Record<ActionKey, string> = useMemo(() => ({
    followTwitter: "from-blue-400 via-blue-500 to-blue-600", // Twitter blue
    followInstagram: "from-purple-500 via-pink-500 to-orange-500", // Instagram gradient
    shareGeneric: "from-green-400 via-teal-500 to-emerald-600", // Generic share, a pleasant green (will not be used for display)
    shareFacebook: "from-blue-600 via-blue-700 to-blue-800", // Facebook blue
  }), []);

  // Define button colors for each social media card for the disabled state
  const buttonColors: Record<ActionKey, { bg: string; text: string; spinner: string }> = useMemo(() => ({
    followTwitter: { bg: 'bg-blue-200', text: 'text-blue-700', spinner: 'border-blue-600' },
    followInstagram: { bg: 'bg-purple-200', text: 'text-purple-700', spinner: 'border-purple-600' },
    shareGeneric: { bg: 'bg-green-200', text: 'text-green-700', spinner: 'border-green-600' }, // (will not be used for display)
    shareFacebook: { bg: 'bg-blue-200', text: 'text-blue-700', spinner: 'border-blue-600' },
  }), []);

  // Load persisted promo status once on mount
  useEffect(() => {
    // Use the userId prop directly
    if (!userId) {
      setStatusLoaded(true); // Treat as loaded if no user to track (e.g., if user not logged in yet)
      return;
    }

    async function loadStatus() {
      try {
        const res = await fetch(`${API_URL}/promo/social-status?user_id=${encodeURIComponent(userId)}`, { credentials: 'include' });
        const data = await res.json();
        if (res.ok) {
          setHasFollowedTwitter(!!data.followTwitter);
          setHasSharedGeneric(!!data.shareGeneric);
          setHasFollowedInstagram(!!data.followInstagram);
          setHasSharedFacebook(!!data.shareFacebook);
        } else {
          console.error("API Error loading social promo status:", data.error || res.statusText);
        }
      } catch (err) {
        console.error("Failed to load social promo status", err);
      } finally {
        setStatusLoaded(true);
      }
    }
    loadStatus();
  }, [userId]); // Dependency on userId prop

  // Animation variants (remain unchanged)
  const cardVariants = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 100, damping: 15 } },
    hover: { scale: 1.03, boxShadow: "0px 10px 30px -5px rgba(0,0,0,0.1)" }
  };
  const buttonVariants = {
    hover: { scale: 1.05, y: -2, transition: { type: "spring", stiffness: 300 } },
    tap: { scale: 0.95 }
  };

  // Define steps in order (MODIFIED ORDER AND REMOVED GENERIC CARD)
  const steps = useMemo(() => {
    const list: Array<{
      key: ActionKey;
      title: string;
      ptsLabel: string;
      desc: string;
      icon: React.ReactNode;
      link: string;
      points: number;
      done: boolean;
      setter: React.Dispatch<React.SetStateAction<boolean>>;
    }> = [];
    
    // 1. Instagram
    if (followLinkInstagram) list.push({ key: 'followInstagram', title: 'Follow on Instagram', ptsLabel: `${followPointsInstagram} PTS`, desc: 'Join our Instagram community and earn points!', icon: <Instagram size={40} />, link: followLinkInstagram, points: followPointsInstagram, done: hasFollowedInstagram, setter: setHasFollowedInstagram });
    
    // 2. Facebook
    if (shareLinkFacebook) list.push({ key: 'shareFacebook', title: 'Share on Facebook', ptsLabel: `${sharePointsFacebook} PTS`, desc: 'Spread the word on Facebook and earn points.', icon: <Facebook size={40} />, link: shareLinkFacebook, points: sharePointsFacebook, done: hasSharedFacebook, setter: setHasSharedFacebook });
    
    // 3. Twitter
    list.push({ key: 'followTwitter', title: 'Follow Us on X', ptsLabel: `${followPointsTwitter} PTS`, desc: 'Earn points by following our X account.', icon: <Twitter size={40} />, link: followLinkTwitter, points: followPointsTwitter, done: hasFollowedTwitter, setter: setHasFollowedTwitter });
    
    return list;
  }, [hasFollowedTwitter, hasSharedGeneric, hasFollowedInstagram, hasSharedFacebook, followLinkInstagram, shareLinkFacebook, followLinkTwitter, followPointsTwitter, followPointsInstagram, sharePointsGeneric, sharePointsFacebook]);


  // Pick first incomplete step
  const current = steps.find(step => !step.done);

  // Don't render until status is loaded
  if (!statusLoaded) return null;

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 4000);
  };

  const handleAction = async (key: ActionKey, title: string, desc: string, link: string, setter: React.Dispatch<React.SetStateAction<boolean>>) => {
    if (!userId) {
      console.warn("User ID not available. Cannot perform social action.");
      setMessage("Please log in to perform this action.");
      return;
    }

    // Open or share logic remains the same
    if (key === 'followTwitter' || key === 'followInstagram') window.open(link, '_blank');
    else if (key === 'shareGeneric') {
      if (navigator.share) await navigator.share({ title, text: desc, url: link });
      else { await navigator.clipboard.writeText(link); setMessage('Link copied!'); }
    } else if (key === 'shareFacebook') window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`, '_blank', 'width=600,height=400');

    setLoadingKey(key);
    setMessage(null);
    setAwardedPoints(0);
    try {
      const res = await fetch(`${API_URL}/promo/social-action`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: key, user_id: userId }) // Pass userId prop
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed');
      if (json.awarded) {
        setter(true);
        setMessage(`+${json.awarded} points!`);
        setAwardedPoints(json.awarded);
        triggerConfetti();
      } else {
        setter(true);
        setMessage(json.message || 'Already completed');
      }
    } catch (e: any) {
      console.error(e);
      setMessage(e.message || 'Error occurred');
    } finally {
      setLoadingKey(null);
      setTimeout(() => { setMessage(null); setAwardedPoints(0); }, 3000);
    }
  };

  const dismiss = (setter: React.Dispatch<React.SetStateAction<boolean>>) => setter(true); // Modified to accept setter

  // Get the specific colors for the current action's button
  // const currentButtonColors = buttonColors[key]; // This line will be moved inside the `if (current)` block

  return (
    <div className="space-y-6 w-full">
      {showConfetti && width && height && <Confetti width={width} height={height} recycle={false} numberOfPieces={300} />}
      <AnimatePresence>
        {message && (
          <motion.div initial={{ opacity: 0, y: -20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.9 }} transition={{ type: "spring", stiffness: 150, damping: 15 }} className="bg-gradient-to-r from-emerald-500 to-green-500 text-white p-4 rounded-xl shadow-lg text-center font-medium text-sm">
            <div className="flex items-center justify-center gap-2">{awardedPoints > 0 ? <Gift size={20}/> : <CheckCircle size={20}/> }<span>{message}</span>{awardedPoints > 0 && <AnimatedPoints points={awardedPoints}/>}</div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex justify-center items-center p-4">
        {current ? ( // Render the current task card if available
          <motion.div
            variants={cardVariants}
            initial="initial"
            animate="animate"
            whileHover="hover"
            className={`w-[250px] flex-shrink-0 relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br ${cardGradients[current.key]} p-6 text-white`}
          >
            <div className="text-center space-y-3">
              {current.icon}
              <div className="text-4xl font-bold">{current.ptsLabel}</div>
              <div className="text-lg font-medium">{current.title}</div>
              <p className="text-xs opacity-80">{current.desc}</p>
            </div>
            <motion.button
              variants={buttonVariants}
              whileHover="hover"
              whileTap="tap"
              onClick={() => handleAction(current.key, current.title, current.desc, current.link, current.setter)}
              disabled={loadingKey===current.key || !userId}
              className={`mt-5 w-full py-3 px-6 font-semibold rounded-lg transition-all duration-200 text-sm ${loadingKey===current.key ? `${buttonColors[current.key].bg} ${buttonColors[current.key].text} cursor-wait` : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            >
              {loadingKey===current.key ? (
                <span className="flex items-center justify-center gap-2">
                  <div className={`w-4 h-4 border-2 ${buttonColors[current.key].spinner} border-t-transparent rounded-full animate-spin`}></div>
                  Processing...
                </span>
              ) : (current.key.startsWith('follow') ? 'Follow Now' : 'Share Now')}
            </motion.button>
            <button onClick={() => dismiss(current.setter)} className="absolute top-2 right-2 text-white opacity-50 hover:opacity-80"><X size={20}/></button>
          </motion.div>
        ) : ( // Render the success card if all tasks are done
          <motion.div
            variants={cardVariants}
            initial="initial"
            animate="animate"
            whileHover="hover"
            className="w-[250px] flex-shrink-0 relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 p-6 text-white text-center"
          >
            <div className="space-y-3">
              <Trophy size={48} className="mx-auto text-yellow-300" />
              <div className="text-3xl font-bold">Congratulations!</div>
              <p className="text-sm opacity-90">
                You've completed all social tasks for this week.
                Look out for new tasks coming soon to earn more points to win rewards!
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Progress Indicator - simplified or enhanced */}
      {(hasFollowedTwitter || hasSharedGeneric || hasFollowedInstagram || hasSharedFacebook) && (
        <div className="flex items-center justify-center space-x-2 pt-2">
          {/* Instagram progress indicator */}
          {followLinkInstagram && (
            <motion.div
              className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasFollowedInstagram ? "bg-purple-500" : "bg-gray-300 dark:bg-gray-600"}`}
              animate={{ scale: hasFollowedInstagram ? [1, 1.2, 1] : 1}}
              transition={{ duration: 0.5, repeat: hasFollowedInstagram ? Infinity : 0 }}
            ></motion.div>
          )}

          {/* Connectors for Instagram -> Facebook -> Twitter */}
          {(followLinkInstagram || shareLinkFacebook) && (
              <div className={`w-10 h-1 rounded-full transition-colors duration-500 ${hasFollowedInstagram || hasSharedFacebook ? "bg-gradient-to-r from-purple-400 to-blue-400" : "bg-gray-200 dark:bg-gray-700"}`}></div>
          )}

          {/* Facebook progress indicator */}
          {shareLinkFacebook && (
            <motion.div
              className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasSharedFacebook ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-600"}`}
              animate={{ scale: hasSharedFacebook ? [1, 1.2, 1] : 1}}
              transition={{ duration: 0.5, repeat: hasSharedFacebook ? Infinity : 0 }}
            ></motion.div>
          )}

          {/* Connector for Facebook -> Twitter */}
          {(shareLinkFacebook || followLinkTwitter) && (
            <div className={`w-10 h-1 rounded-full transition-colors duration-500 ${hasSharedFacebook || hasFollowedTwitter ? "bg-gradient-to-r from-blue-400 to-blue-500" : "bg-gray-200 dark:bg-gray-700"}`}></div>
          )}

          {/* Twitter progress indicator */}
          <motion.div
            className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasFollowedTwitter ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-600"}`}
            animate={{ scale: hasFollowedTwitter ? [1, 1.2, 1] : 1}}
            transition={{ duration: 0.5, repeat: hasFollowedTwitter ? Infinity : 0 }}
          ></motion.div>
        </div>
      )}
    </div>
  );
}