// components/Sidebar.tsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Heart,
  Receipt,
  Gift,
  Lock,
  Zap,
  Clock,
  X,
  Calendar,
  Salad,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import moment from 'moment';
import AnimatedLogo from './AnimatedLogo';
import { useCart } from '@/contexts/CartContext'; // NEW

export interface SidebarStats {
  totalItems: number;
  totalPrice: number;
  predictedSavings: number;
  currentSessionSavings: number; // NEW
  totalLifetimeSavings: number; // NEW
}

interface SidebarProps {
  theme: 'dark' | 'light';
  stats?: SidebarStats;
  isMobileView?: boolean;
  onClose?: () => void;
  userName?: string;
  onboardingComplete?: boolean;
  subscriptionStatus?: string | null;
  trialEndsAt?: string | null;
}

const navItems = [
  { icon: <LayoutDashboard size={24} />, label: 'Dashboard', href: '/dashboard', description: 'Overview & insights' },
  { icon: <ShoppingCart size={24} />, label: 'My Grocery Hub', href: '/smart_groceries', description: 'Smart shopping lists' },
  { icon: <Calendar size={24} />, label: 'Prep & Plate', href: '/nutrition_dashboard', description: 'Meal planning & nutrition' },
  { icon: <Salad size={24} />, label: 'My Cookbook', href: '/cookbook', description: 'A social cooking experience' },
  { icon: <Gift size={24} />, label: 'Rewards', href: '/rewards', description: 'Earn points & rewards' },
  { icon: <Receipt size={24} />, label: 'Insights', href: '/journeypage', description: 'Track your journey' }
];

export default function Sidebar({
  theme,
  stats,
  isMobileView = false,
  onClose,
  userName,
  onboardingComplete,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { totalLifetimeSavings } = useCart(); // NEW: Access totalLifetimeSavings

  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [userNickname, setUserNickname] = useState(userName || '');
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;

      const userId = session.user.id;

      const { data: userInfo, error: userError } = await supabase
        .from('users')
        .select('user_nickname, subscription_status, trial_ends_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (userError) {
        console.error("Error fetching user info for sidebar:", userError.message);
      } else if (userInfo) {
        setUserNickname(userInfo.user_nickname ?? '');
        setSubscriptionStatus(userInfo.subscription_status || null);
        setTrialEndsAt(userInfo.trial_ends_at || null);
      }

      const invoiceCountRes = await supabase
        .from('invoices')
        .select('id', { head: true, count: 'exact' })
        .eq('user_id', userId);

      const count = invoiceCountRes.count ?? 0;
      setHasUploadedInvoices(count > 0);
    });
  }, []);

  useEffect(() => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setDaysLeft(diffDays >= 0 ? diffDays : 0);
    } else {
      setDaysLeft(null);
    }
  }, [subscriptionStatus, trialEndsAt]);

  const getUserStatusText = () => {
    if (subscriptionStatus === 'active') {
      return (
        <span className="flex items-center text-emerald-400 dark:text-emerald-300 font-medium text-sm">
          <Zap size={14} className="mr-1" /> Premium User
        </span>
      );
    } else if (subscriptionStatus === 'trialing' && daysLeft !== null) {
      if (daysLeft > 0) {
        return (
          <span className="flex items-center text-yellow-400 dark:text-yellow-300 font-medium text-sm">
            <Clock size={14} className="mr-1" /> Trial: {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
          </span>
        );
      } else {
        return (
          <span className="flex items-center text-red-400 dark:text-red-300 font-medium text-sm">
            <Zap size={14} className="mr-1" /> Trial Ended
          </span>
        );
      }
    } else if (subscriptionStatus === 'canceled') {
      return (
        <span className="flex items-center text-gray-500 dark:text-gray-400 text-sm">
          Canceled
        </span>
      );
    } else {
      return (
        <span className="flex items-center text-blue-400 dark:text-blue-300 font-medium text-sm">
          <Zap size={14} className="mr-1" /> Trial User
        </span>
      );
    }
  };

  const handleNavigate = (href: string) => {
    router.push(href);
    if (onClose) {
      onClose();
    }
  };

  // Mobile-specific styles (unchanged, but will receive currentSessionSavings as part of stats)
  if (isMobileView) {
    return (
      <motion.div
        initial={{ x: "-100%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed inset-0 w-full h-full backdrop-blur-md z-50"
        style={{
          backgroundColor:
            theme === 'dark'
              ? 'rgba(17, 24, 39, 0.95)'
              : 'rgba(255, 255, 255, 0.95)',
        }}
      >
        <div className="flex flex-col h-full">
          {/* Header Section */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12">
                <AnimatedLogo />
              </div>
              <div>
                <p className="text-lg font-semibold">{userNickname || "Guest"}</p>
                {getUserStatusText()}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-3 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X size={24} className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} />
            </button>
          </div>

          {/* Navigation Section */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <nav className="space-y-3">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/' && pathname.startsWith(item.href));

                const isPremiumFeature = [].includes(item.href);
                const isSubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'trialing';
                const disabledBySubscription = isPremiumFeature && !isSubscribed;
                const disabledByInvoices =
                  item.href !== '/dashboard' &&
                  item.href !== '/invoices' &&
                  !hasUploadedInvoices;
                const disabled = disabledBySubscription || disabledByInvoices;

                return (
                  <motion.div
                    key={item.href}
                    whileTap={{ scale: 0.98 }}
                    onClick={(e) => {
                      if (disabled) {
                        e.preventDefault();
                        if (disabledBySubscription) {
                          alert("Upgrade to Premium to access this feature!");
                        } else if (disabledByInvoices) {
                          alert("Upload invoices to unlock this section!");
                        }
                      } else {
                        handleNavigate(item.href);
                      }
                    }}
                    className={`
                      flex items-center p-4 rounded-2xl transition-all duration-200
                      ${isActive
                        ? theme === 'dark'
                          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-lg'
                          : 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-white shadow-lg'
                        : theme === 'dark'
                          ? 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/70'
                          : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                      }
                      ${disabled
                        ? 'opacity-50 cursor-not-allowed'
                        : 'cursor-pointer hover:shadow-md active:shadow-sm'
                      }
                    `}
                  >
                    <div className={`
                      flex items-center justify-center w-12 h-12 rounded-xl mr-4
                      ${isActive
                        ? 'bg-white/20'
                        : theme === 'dark'
                          ? 'bg-gray-700'
                          : 'bg-white'
                      }
                    `}>
                      {React.cloneElement(item.icon, {
                        className: isActive
                          ? 'text-white'
                          : theme === 'dark'
                            ? 'text-gray-300'
                            : 'text-gray-600'
                      })}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className={`
                        text-lg font-semibold
                        ${isActive ? 'text-white' : ''}
                      `}>
                        {item.label}
                      </h3>
                      <p className={`
                        text-sm mt-1
                        ${isActive
                          ? 'text-white/80'
                          : theme === 'dark'
                            ? 'text-gray-400'
                            : 'text-gray-500'
                        }
                      `}>
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {disabled && (
                        <Lock size={20} className="text-gray-400" />
                      )}
                      {!disabled && (
                        <ChevronRight
                          size={20}
                          className={
                            isActive
                              ? 'text-white/60'
                              : theme === 'dark'
                                ? 'text-gray-500'
                                : 'text-gray-400'
                          }
                        />
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </nav>
          </div>

          {/* Stats Section for Grocery Hub (Mobile) */}
          {pathname === '/smart_groceries' && stats && (
            <div className="p-6 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-xl font-bold mb-4 text-center">Shopping Stats</h3>
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-4 text-white">
                  <p className="text-sm opacity-90">Total Items</p>
                  <p className="text-2xl font-bold">{stats.totalItems}</p>
                </div>
                <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl p-4 text-white">
                  <p className="text-sm opacity-90">Total Price</p>
                  <p className="text-2xl font-bold">${stats.totalPrice.toFixed(2)}</p>
                </div>
                
                {/* NEW: Current Session Savings for Mobile Sidebar */}
                {stats.currentSessionSavings > 0 && (
                    <div className="bg-gradient-to-r from-lime-500 to-green-500 rounded-2xl p-4 text-white">
                        <p className="text-sm opacity-90">Session Savings</p>
                        <p className="text-2xl font-bold">${stats.currentSessionSavings.toFixed(2)}</p>
                    </div>
                )}
                {/* NEW: Total Lifetime Savings for Mobile Sidebar */}
                {totalLifetimeSavings > 0 && (
                    <div className="bg-gradient-to-r from-cyan-500 to-blue-500 rounded-2xl p-4 text-white">
                        <p className="text-sm opacity-90">Lifetime Savings</p>
                        <p className="text-2xl font-bold">${totalLifetimeSavings.toFixed(2)}</p>
                    </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  // Desktop version
  const statCardClasses = 'bg-black/30 rounded-lg p-3';
  const statLabelClasses = 'text-sm text-gray-400';
  const statValueClasses = 'text-xl font-bold';

  return (
    <motion.div
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="w-64 h-full backdrop-blur-md border-r"
      style={{
        backgroundColor:
          theme === 'dark'
            ? 'rgba(17, 24, 39, 0.9)'
            : 'rgba(255, 255, 255, 0.9)',
      }}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10">
              <AnimatedLogo />
            </div>
            <div>
              <p className="font-medium">{userNickname || "Guest"}</p>
              {getUserStatusText()}
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href));

            const isPremiumFeature = [].includes(item.href);
            const isSubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'trialing';
            const disabledBySubscription = isPremiumFeature && !isSubscribed;
            const disabledByInvoices =
              item.href !== '/dashboard' &&
              item.href !== '/invoices' &&
              !hasUploadedInvoices;
            const disabled = disabledBySubscription || disabledByInvoices;

            return (
              <div key={item.href} className="relative">
                <motion.div
                  whileHover={disabled ? {} : { x: 5 }}
                  onClick={(e) => {
                    if (disabled) {
                      e.preventDefault();
                      if (disabledBySubscription) {
                        alert("Upgrade to Premium to access this feature!");
                      } else if (disabledByInvoices) {
                        alert("Upload invoices to unlock this section!");
                      }
                    } else {
                      handleNavigate(item.href);
                    }
                  }}
                  className={`
                    flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors
                    ${isActive
                      ? theme === 'dark'
                        ? 'bg-gray-700 text-white'
                        : 'bg-gradient-to-br from-emerald-500/30 to-green-400/20'
                      : theme === 'dark'
                        ? 'hover:bg-gray-700 text-gray-300'
                        : 'hover:bg-gradient-to-br from-emerald-200/30 to-green-400/20 text-gray-700'
                    }
                    ${disabled
                      ? 'opacity-50 pointer-events-none cursor-not-allowed'
                      : 'cursor-pointer'
                    }
                  `}
                  title={
                    disabledBySubscription
                      ? 'Upgrade to Premium to unlock this feature'
                      : disabledByInvoices
                        ? 'Upload invoices to unlock this section'
                        : item.label
                  }
                >
                  {React.cloneElement(item.icon, { size: 18 })}
                  <span className="flex-1">{item.label}</span>
                  {disabled && <Lock size={16} className="text-gray-400" />}
                </motion.div>
              </div>
            );
          })}
        </nav>

        {pathname === '/smart_groceries' && stats && (
          <div className="mt-8 p-3 ">
            <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
            <div className="space-y-3">
              <div className={`${statCardClasses} bg-gradient-to-r from-emerald-100 to-teal-100`}>
                <p className={`${statLabelClasses} text-gray-700`}>Total Items</p>
                <p className={statValueClasses}>{stats.totalItems}</p>
              </div>
              <div className={`${statCardClasses} bg-gradient-to-r from-emerald-100 to-teal-100`}>
                <p className={`${statLabelClasses} text-gray-700`}>Total Price</p>
                <p className={`${statValueClasses} text-green-400 `}>
                  ${stats.totalPrice.toFixed(2)}
                </p>
              </div>

              {/* NEW: Current Session Savings for Desktop Sidebar */}
              {stats.currentSessionSavings > 0 && (
                <div className={`${statCardClasses} bg-gradient-to-r from-lime-100 to-green-100`}>
                    <p className={`${statLabelClasses} text-gray-700`}>Session Savings</p>
                    <p className={`${statValueClasses} text-lime-600`}>
                      ${stats.currentSessionSavings.toFixed(2)}
                    </p>
                </div>
              )}
              {/* NEW: Total Lifetime Savings for Desktop Sidebar */}
              {totalLifetimeSavings > 0 && (
                <div className={`${statCardClasses} bg-gradient-to-r from-cyan-100 to-blue-100`}>
                    <p className={`${statLabelClasses} text-gray-700`}>Total Savings</p>
                    <p className={`${statValueClasses} text-cyan-600`}>
                      ${totalLifetimeSavings.toFixed(2)}
                    </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}