// components/SocialPromo.tsx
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
    <div className="space-y-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-green-100 text-green-800 p-2 rounded"
        >
          {message}
        </motion.div>
      )}

      <button
        onClick={handleFollow}
        disabled={followLoading || hasFollowed}
        className={`w-full py-2 font-semibold rounded ${
          hasFollowed
            ? "bg-gray-300 text-gray-700 cursor-default"
            : "bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {hasFollowed
          ? `✔️ Followed`
          : followLoading
          ? "⏳ Following..."
          : `Follow us on socials to earn ${followPoints} points`}
      </button>

      <button
        onClick={handleShare}
        disabled={!hasFollowed || shareLoading}
        className={`w-full py-2 font-semibold rounded ${
          !hasFollowed
            ? "bg-gray-200 text-gray-400 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700"
        }`}
      >
        {shareLoading
          ? "⏳ Sharing..."
          : `Share this post to get ${sharePoints} points`}
      </button>
    </div>
  );
}
