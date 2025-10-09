"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, animate, AnimatePresence } from "framer-motion";
import { Twitter, Instagram, Facebook, Gift, CheckCircle, X, Trophy } from "lucide-react";
import Confetti from 'react-confetti';
import { useWindowSize } from '@uidotdev/usehooks';
import { supabase } from '@/lib/supabaseClient';
import { InstagramEmbed } from 'react-social-media-embed';


type ActionKey = 'followInstagram' | 'shareFacebook' | 'shareTwitter' | 'followTwitter' | 'shareInstagram';

interface SocialPost {
  platform: 'instagram' | 'facebook' | 'twitter';
  url: string;
}

interface SocialPromoProps {
  userId: string;
  followLinkTwitter: string;
  followLinkInstagram: string;
  followPointsTwitter?: number;
  followPointsInstagram?: number;
  sharePointsFacebook?: number;
  sharePointsTwitter?: number;
  sharePointsInstagram?: number;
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


const PostPreviewCard = ({ platform, url }: { platform: ActionKey; url: string }) => {
  if (platform === 'shareInstagram') {
    return (
      // CHANGED: Wrapped the embed in an anchor tag to make the preview clickable.
      <a href={url} target="_blank" rel="noopener noreferrer" className="block">
        <div className="bg-white rounded-lg overflow-hidden [&>div]:!m-0 max-h-[350px]">
           {/* ADDED: pointer-events-none ensures the link is clickable, not the embed's content */}
          <div className="overflow-hidden pointer-events-none">
            <InstagramEmbed url={url} width="100%" />
          </div>
        </div>
      </a>
    );
  }

  // Fallback for other platforms (Facebook, Twitter)
  const icons: Record<string, React.ReactNode> = {
    facebook: <Facebook size={32} />,
    twitter: <Twitter size={32} />,
    followInstagram: <Instagram size={32} />,
    followTwitter: <Twitter size={32} />,
  };
  const platformName: Record<string, string> = {
    facebook: "Facebook",
    twitter: "X (Twitter)",
  };

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block p-4 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">{icons[platform]}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate">New Post on {platformName[platform]}</p>
          <p className="text-xs opacity-70 truncate">{url}</p>
        </div>
      </div>
    </a>
  );
};

export default function SocialPromo({
  userId,
  followLinkTwitter,
  followLinkInstagram,
  followPointsTwitter = 50,
  followPointsInstagram = 50,
  sharePointsFacebook = 50,
  sharePointsTwitter = 50,
  sharePointsInstagram = 50,
}: SocialPromoProps) {
  const [completedActions, setCompletedActions] = useState<ActionKey[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingKey, setLoadingKey] = useState<ActionKey | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [awardedPoints, setAwardedPoints] = useState<number>(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const { width, height } = useWindowSize();

  const cardGradients: Record<ActionKey, string> = useMemo(() => ({
    shareInstagram: "from-purple-500 via-pink-500 to-orange-500",
    followInstagram: "from-purple-500 via-pink-500 to-orange-500",
    shareFacebook: "from-blue-600 via-blue-700 to-blue-800",
    shareTwitter: "from-blue-300 via-blue-400 to-blue-500",
    followTwitter: "from-blue-400 via-blue-500 to-blue-600",
  }), []);

  const buttonColors: Record<ActionKey, { bg: string; text: string; spinner: string }> = useMemo(() => ({
    shareInstagram: { bg: 'bg-purple-200', text: 'text-purple-700', spinner: 'border-purple-600' },
    followInstagram: { bg: 'bg-purple-200', text: 'text-purple-700', spinner: 'border-purple-600' },
    shareFacebook: { bg: 'bg-blue-200', text: 'text-blue-700', spinner: 'border-blue-600' },
    shareTwitter: { bg: 'bg-blue-200', text: 'text-blue-700', spinner: 'border-blue-600' },
    followTwitter: { bg: 'bg-blue-200', text: 'text-blue-700', spinner: 'border-blue-600' },
  }), []);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [postsRes, statusRes] = await Promise.all([
          supabase.from('social_links').select('*'),
          supabase.functions.invoke('get-social-status')
        ]);

        if (postsRes.data) {
          setSocialPosts(postsRes.data.filter(p => p.url) as SocialPost[]);
        }
        if (statusRes.data) {
          const completed = Object.entries(statusRes.data)
            .filter(([_, value]) => value)
            .map(([key]) => key as ActionKey);
          setCompletedActions(completed);
        }
      } catch (err) {
        console.error("Failed to load social promo data", err);
      } finally {
        setLoading(false);
      }
    }
    if (userId) loadData();
  }, [userId]);

  const cardVariants = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 100, damping: 15 } },
    hover: { scale: 1.03, boxShadow: "0px 10px 30px -5px rgba(0,0,0,0.1)" }
  };
  const buttonVariants = {
    hover: { scale: 1.05, y: -2, transition: { type: "spring", stiffness: 300 } },
    tap: { scale: 0.95 }
  };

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
      setter: (isDone: boolean) => void;
    }> = [];

    const findPostUrl = (platform: 'instagram' | 'facebook' | 'twitter') => socialPosts.find(p => p.platform === platform)?.url;
    
    const instagramUrl = findPostUrl('instagram');
    if (instagramUrl) {
      list.push({
        key: 'shareInstagram',
        title: 'Share on Instagram',
        ptsLabel: `${sharePointsInstagram} PTS`,
        desc: 'Share our latest post on Instagram!',
        icon: <Instagram size={40} />,
        link: instagramUrl,
        points: sharePointsInstagram,
        done: completedActions.includes('shareInstagram'),
        setter: (isDone) => setCompletedActions(prev => isDone ? [...prev, 'shareInstagram'] : prev.filter(a => a !== 'shareInstagram')),
      });
    }    
    //const facebookUrl = findPostUrl('facebook');
    //if (facebookUrl) list.push({
      //key: 'shareFacebook',
      //title: 'Share on Facebook',
      //ptsLabel: `${sharePointsFacebook} PTS`,
      //desc: 'Share our latest update on Facebook!',
      //icon: <Facebook size={40} />,
      //link: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(facebookUrl)}`,
      //points: sharePointsFacebook,
      //done: completedActions.includes('shareFacebook'),
      //setter: (isDone) => setCompletedActions(prev => isDone ? [...prev, 'shareFacebook'] : prev.filter(a => a !== 'shareFacebook')),
    //});

    //const twitterUrl = findPostUrl('twitter');
    //if (twitterUrl) list.push({
      //key: 'shareTwitter',
      //title: 'Share on X',
      //ptsLabel: `${sharePointsTwitter} PTS`,
      //desc: 'Retweet our latest news and earn points!',
      //icon: <Twitter size={40} />,
      //link: `https://twitter.com/intent/tweet?url=${encodeURIComponent(twitterUrl)}`,
      //points: sharePointsTwitter,
      //done: completedActions.includes('shareTwitter'),
      //setter: (isDone) => setCompletedActions(prev => isDone ? [...prev, 'shareTwitter'] : prev.filter(a => a !== 'shareTwitter')),
    //});
    
    list.push({
      key: 'followInstagram',
      title: 'Follow on Instagram',
      ptsLabel: `${followPointsInstagram} PTS`,
      desc: 'Join our Instagram community for updates!',
      icon: <Instagram size={40} />,
      link: followLinkInstagram,
      points: followPointsInstagram,
      done: completedActions.includes('followInstagram'),
      setter: (isDone) => setCompletedActions(prev => isDone ? [...prev, 'followInstagram'] : prev.filter(a => a !== 'followInstagram')),
    });

    //list.push({
      //key: 'followTwitter',
      //title: 'Follow Us on X',
      //ptsLabel: `${followPointsTwitter} PTS`,
      //desc: 'Earn points by following our X account.',
      //icon: <Twitter size={40} />,
      //link: followLinkTwitter,
      //points: followPointsTwitter,
      //done: completedActions.includes('followTwitter'),
      //setter: (isDone) => setCompletedActions(prev => isDone ? [...prev, 'followTwitter'] : prev.filter(a => a !== 'followTwitter')),
    //});

    return list;
  }, [completedActions, socialPosts, followLinkInstagram, followLinkTwitter, followPointsInstagram, followPointsTwitter, sharePointsFacebook, sharePointsInstagram, sharePointsTwitter]);

  const current = steps.find(step => !step.done);

  if (loading) return null;

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 4000);
  };

  const handleAction = async (key: ActionKey, link: string, setter: (isDone: boolean) => void) => {
    if (!userId) {
      setMessage("Please log in to perform this action.");
      return;
    }
    
    // CHANGED: Removed the conditional check. This now opens the link for ALL actions (follow and share).
    window.open(link, '_blank', 'noopener,noreferrer,width=600,height=400');
    
    setLoadingKey(key);
    setMessage(null);
    setAwardedPoints(0);

    try {
      const { data, error } = await supabase.functions.invoke('record-social-action', {
        body: { action_type: key }
      });
      if (error) throw new Error(error.message);

      if (data.awarded_new) {
        setter(true);
        setMessage(`+${data.points} points!`);
        setAwardedPoints(data.points);
        triggerConfetti();
      } else {
        setter(true);
        setMessage(data.message || 'Already completed');
      }

    } catch (e: any) {
      setMessage(e.message || 'Error occurred');
    } finally {
      setLoadingKey(null);
      setTimeout(() => { setMessage(null); setAwardedPoints(0); }, 3000);
    }
  };

  const dismiss = (setter: (isDone: boolean) => void) => setter(true);

return (
  <div className="space-y-6 w-full">
    {showConfetti && width && height && <Confetti width={width} height={height} recycle={false} numberOfPieces={300} />}
    <AnimatePresence>
      {message && (
        <motion.div initial={{ opacity: 0, y: -20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.9 }} className="bg-gradient-to-r from-emerald-500 to-green-500 text-white p-4 rounded-xl shadow-lg text-center font-medium text-sm">
          <div className="flex items-center justify-center gap-2">{awardedPoints > 0 ? <Gift size={20}/> : <CheckCircle size={20}/> }<span>{message}</span>{awardedPoints > 0 && <AnimatedPoints points={awardedPoints}/>}</div>
        </motion.div>
      )}
    </AnimatePresence>
    <div className="flex justify-center items-center p-4">
      {current ? (
<motion.div
  key={current.key}
  variants={cardVariants}
  initial="initial"
  animate="animate"
  whileHover="hover"
  // Changed max-w-sm to max-w-xs and reduced padding
  className={`w-full max-w-md relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br ${cardGradients[current.key]} p-4 text-white`}
>
  <button onClick={() => dismiss(current.setter)} className="absolute top-2 right-2 text-white opacity-50 hover:opacity-80"><X size={16}/></button>
  <div className="text-center space-y-3">
    <h3 className="text-base font-bold">Help spread the word!</h3>
    <PostPreviewCard platform={current.key as any} url={current.link} />
    <p className="text-xs opacity-80">We need your help to share the love</p>
  </div>
  <motion.button
    variants={buttonVariants}
    whileHover="hover"
    whileTap="tap"
    onClick={() => handleAction(current.key, current.link, current.setter)}
    disabled={loadingKey===current.key || !userId}
    className={`mt-4 w-full py-2 px-4 font-semibold rounded-lg transition-all duration-200 text-xs ${loadingKey===current.key ? `${buttonColors[current.key].bg} ${buttonColors[current.key].text} cursor-wait` : 'bg-white text-gray-800 hover:bg-gray-50'}`}
  >
    {loadingKey===current.key ? (
      <span className="flex items-center justify-center gap-2">
        <div className={`w-3 h-3 border-2 ${buttonColors[current.key].spinner} border-t-transparent rounded-full animate-spin`}></div>
        Processing...
      </span>
    ) : (current.key.startsWith('follow') ? 'Follow Now' : 'Share Now')}
  </motion.button>
</motion.div>      ) : (
<motion.div
  variants={cardVariants}
  initial="initial"
  animate="animate"
  whileHover="hover"
  className="w-full max-w-sm relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 p-6 text-white text-center"
>
  <div className="space-y-3">
    <Trophy size={48} className="mx-auto text-yellow-300" />
    <div className="text-3xl font-bold">Congratulations!</div>
    <p className="text-sm opacity-90">
      You've completed all social tasks. Check back soon for more!
    </p>
  </div>
</motion.div>
      )}
    </div>
  </div>
); 
}