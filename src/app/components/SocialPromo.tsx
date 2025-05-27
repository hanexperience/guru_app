"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";

interface SocialPromoProps {
  followLink: string;
  shareUrl: string;
  followPoints?: number;
  sharePoints?: number;
}

export default function SocialPromo({
  followLink,
  shareUrl,
  followPoints = 50,
  sharePoints = 50,
}: SocialPromoProps) {
  const [hasFollowed, setHasFollowed] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleFollow = async () => {
    setFollowLoading(true);
    try {
      // open the social link in new tab
      window.open(followLink, "_blank");
      // call your backend
      const res = await fetch("/promo/follow", { method: "POST", credentials: "include" });
      const json = await res.json();
      if (json.awarded) {
        setHasFollowed(true);
        setMessage(`+${json.awarded} points for following!`);
      } else {
        setMessage("Already earned follow points.");
      }
    } catch (err) {
      console.error(err);
      setMessage("Follow failed. Try again.");
    } finally {
      setFollowLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleShare = async () => {
    if (!hasFollowed) return;
    setShareLoading(true);
    try {
      // native share if available
      if (navigator.share) {
        await navigator.share({ url: shareUrl });
      } else {
        // fallback: copy link
        await navigator.clipboard.writeText(shareUrl);
        alert("Link copied! Share it to earn points.");
      }
      // backend credit
      const res = await fetch("/promo/share", { method: "POST", credentials: "include" });
      const json = await res.json();
      if (json.awarded) {
        setMessage(`+${json.awarded} points for sharing!`);
      } else {
        setMessage("Already earned share points.");
      }
    } catch (err) {
      console.error(err);
      setMessage("Share failed. Try again.");
    } finally {
      setShareLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  return (
    <div className="space-y-4">
      {/* Success Message */}
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          className="bg-gradient-to-r from-green-400 to-emerald-500 text-white p-4 rounded-2xl shadow-lg text-center font-medium"
        >
          <div className="flex items-center justify-center gap-2">
            <span className="text-xl">🎉</span>
            {message}
          </div>
        </motion.div>
      )}

      {/* Follow Card */}
      <motion.div
        className="relative overflow-hidden rounded-3xl shadow-lg"
        whileHover={{ scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <div className="bg-gradient-to-br from-emerald-400 via-teal-500 to-green-500 p-6">
          <div className="text-center space-y-4">
            <div className="text-white/90 text-6xl font-bold">
              {followPoints}
            </div>
            <div className="text-white/80 text-lg font-medium">
              Follow & Earn
            </div>
            <div className="text-white/70 text-sm">
              Connect with us on social media
            </div>
          </div>
        </div>

        <div className="bg-white p-4">
          <button
            onClick={handleFollow}
            disabled={followLoading || hasFollowed}
            className={`w-full py-3 px-6 font-semibold rounded-2xl transition-all duration-200 ${
              hasFollowed
                ? "bg-gray-100 text-gray-600 cursor-default"
                : followLoading
                ? "bg-blue-100 text-blue-600"
                : "bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 hover:shadow-lg transform hover:scale-105"
            }`}
          >
            {hasFollowed ? (
              <span className="flex items-center justify-center gap-2">
                <span className="text-green-500">✓</span>
                Following - Points Earned!
              </span>
            ) : followLoading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                Following...
              </span>
            ) : (
              "Follow Us Now"
            )}
          </button>
        </div>
      </motion.div>

      {/* Share Card: only show after follow */}
      {hasFollowed && (
        <motion.div
          className="relative overflow-hidden rounded-3xl shadow-lg"
          whileHover={{ scale: 1.02 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="bg-gradient-to-br from-green-400 via-teal-500 to-blue-500 p-6">
            <div className="text-center space-y-4">
              <div className="text-white/90 text-6xl font-bold">
                {sharePoints}
              </div>
              <div className="text-white/80 text-lg font-medium">
                Share & Boost
              </div>
              <div className="text-white/70 text-sm">
                Spread the word with friends
              </div>
            </div>
          </div>

          <div className="bg-white p-4">
            <button
              onClick={handleShare}
              disabled={shareLoading}
              className={`w-full py-3 px-6 font-semibold rounded-2xl transition-all duration-200 ${
                shareLoading
                  ? "bg-green-100 text-green-600"
                  : "bg-gradient-to-r from-green-500 to-teal-600 text-white hover:from-green-600 hover:to-teal-700 hover:shadow-lg transform hover:scale-105"
              }`}
            >
              {shareLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                  Sharing...
                </span>
              ) : (
                "Share Now"
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* Progress Indicator */}
      <div className="flex items-center justify-center space-x-2 pt-2">
        <div className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasFollowed ? "bg-blue-500" : "bg-gray-300"}`}></div>
        <div className={`w-8 h-1 rounded-full transition-colors duration-300 ${hasFollowed ? "bg-gradient-to-r from-blue-500 to-green-500" : "bg-gray-200"}`}></div>
        <div className={`w-3 h-3 rounded-full transition-colors duration-300 ${hasFollowed ? "bg-green-500" : "bg-gray-300"}`}></div>
      </div>
    </div>
  );
}
