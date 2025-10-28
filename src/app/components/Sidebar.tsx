// components/Sidebar.tsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  ChevronLeft,
  Crown,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import moment from 'moment';
import AnimatedLogo from '@/components/AnimatedLogo';
import { useCart } from '@/contexts/CartContext';
import * as Tooltip from '@radix-ui/react-tooltip';

export interface SidebarStats {
  totalItems: number;
  totalPrice: number;
  predictedSavings: number;
  currentSessionSavings: number;
  totalLifetimeSavings: number;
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

export const creatorNavItem = {
  icon: <Crown size={24} />,
  label: 'Creator Hub',
  href: '/creator',
  description: 'Manage recipes & earnings'
};
export const navItems = [
  { icon: <LayoutDashboard size={24} />, label: 'Dashboard', href: '/dashboard', description: 'Overview & insights' },
  { icon: <ShoppingCart size={24} />, label: 'My Grocery Hub', href: '/smart_groceries', description: 'Smart shopping lists' },
  { icon: <Calendar size={24} />, label: 'Prep & Plate', href: '/nutrition_dashboard', description: 'Meal planning & nutrition' },
  { icon: <Salad size={24} />, label: 'My Cookbook', href: '/cookbook', description: 'A social cooking experience' },
  { icon: <Receipt size={24} />, label: 'Insights', href: '/journeypage', description: 'Track your journey' }
];

const TooltipWrapper = ({ children, label, isMinimized }) => {
  if (!isMinimized) {
    return <>{children}</>; // Don't wrap if not minimized
  }
  return (
    <Tooltip.Provider delayDuration={100}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            className="bg-gray-900 dark:bg-gray-700 text-white text-xs px-2 py-1 rounded shadow-lg z-[100]"
            sideOffset={5}
            side="right" // Show tooltip to the right
          >
            {label}
            <Tooltip.Arrow className="fill-current text-gray-900 dark:text-gray-700" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
};

export default function Sidebar({
  theme,
  stats,
  isMobileView = false,
  onClose,
  userName,
  onboardingComplete: initialOnboardingComplete,
  subscriptionStatus: propsSubscriptionStatus,
  trialEndsAt: propsTrialEndsAt,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { totalLifetimeSavings } = useCart();

  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(propsSubscriptionStatus);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(propsTrialEndsAt);
  const [userNickname, setUserNickname] = useState(userName || '');
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(initialOnboardingComplete || false);
  const [isCreator, setIsCreator] = useState(false);
  // --- STATE FOR MINIMIZED SIDEBAR ---
  const [isMinimized, setIsMinimized] = useState(false);

  // ... (Your useEffect hooks remain the same)
  useEffect(() => {
    const fetchUserData = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const userId = session.user.id;

        const [userPromise, creatorPromise, invoiceCountPromise] = [
            supabase
                .from('users')
                .select('user_nickname, subscription_status, trial_ends_at, onboarding_complete')
                .eq('user_id', userId)
                .maybeSingle(),
            supabase
                .from('creators')
                .select('is_verified')
                .eq('user_id', userId)
                .maybeSingle(),
            supabase
                .from('invoices')
                .select('id', { head: true, count: 'exact' })
                .eq('user_id', userId)
        ];

        const [{ data: userInfo, error: userError }, { data: creatorInfo, error: creatorError }, invoiceCountRes] = await Promise.all([userPromise, creatorPromise, invoiceCountPromise]);

        if (userError) console.error("Error fetching user info for sidebar:", userError.message);
        if (creatorError) console.error("Error fetching creator status for sidebar:", creatorError.message);

        if (userInfo) {
            setUserNickname(userInfo.user_nickname ?? '');
            setOnboardingComplete(userInfo.onboarding_complete || false);
            setSubscriptionStatus(userInfo.subscription_status || null); // <-- Update state
            setTrialEndsAt(userInfo.trial_ends_at || null);
        }

        if (creatorInfo && creatorInfo.is_verified) {
            setIsCreator(true);
        }

        const count = invoiceCountRes.count ?? 0;
        setHasUploadedInvoices(count > 0);
    };

    fetchUserData();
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

const isFeatureLocked = (href: string) => {
    if (href === '/dashboard') return false; 

    const isSubscribed = (subscriptionStatus === 'active') || 
                         (subscriptionStatus === 'trialing' && (daysLeft || 0) > 0);

    return !onboardingComplete || !isSubscribed;
  };

  const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;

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
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            {/* ... (header content is the same) */}
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12">
                <AnimatedLogo/>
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

          <div className="flex-1 overflow-y-auto px-4 py-6">
            <nav className="space-y-3">
              {allNavItems.map((item) => {
                // ... (nav item mapping is the same)
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                const disabled = isFeatureLocked(item.href);

                return (
                  <motion.div
                    key={item.href}
                    whileTap={{ scale: 0.98 }}
                    onClick={(e) => {
                      if (disabled) {
                        e.preventDefault();
                        alert("Please complete the setup on your dashboard to unlock all features!");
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

            {/* ✅ MOVED: Beta text is now under the nav items in the scrollable area */}
            <div className="mt-8 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    We are currently in Beta
                </p>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

 const statCardClasses = 'bg-black/30 rounded-lg p-3';
  const statLabelClasses = 'text-sm text-gray-400';
  const statValueClasses = 'text-xl font-bold';

  // --- Animation Variants for Width ---
  const sidebarVariants = {
    open: { width: 256, transition: { type: "spring", stiffness: 300, damping: 30 } }, // w-64
    minimized: { width: 80, transition: { type: "spring", stiffness: 300, damping: 30 } } // w-20
  };

  return (
    <motion.div
      // --- ANIMATE WIDTH ---
      variants={sidebarVariants}
      animate={isMinimized ? "minimized" : "open"}
      initial={false} // Don't animate on initial load
      className="h-full backdrop-blur-md border-r relative overflow-hidden" // Added relative & overflow-hidden
      style={{
        backgroundColor:
          theme === 'dark'
            ? 'rgba(17, 24, 39, 0.9)'
            : 'rgba(255, 255, 255, 0.9)',
        borderColor: theme === 'dark' ? 'rgba(55, 65, 81, 0.5)' : 'rgba(229, 231, 235, 0.5)'
      }}
    >
      {/* --- Toggle Button --- */}
      <button
        onClick={() => setIsMinimized(!isMinimized)}
        className={`absolute top-48 -right-2 z-10 p-1 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${
          theme === 'dark'
            ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
            : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-100'
        }`}
        aria-label={isMinimized ? "Expand sidebar" : "Minimize sidebar"}
      >
        {isMinimized ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      {/* --- Content Area --- */}
      {/* Added AnimatePresence and key for smooth content transition */}
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={isMinimized ? 'minimized' : 'open'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="p-4 h-full flex flex-col" // Added h-full flex flex-col
        >
          {/* Header Section */}
          <div className={`flex items-center mb-6 ${isMinimized ? 'justify-center' : ''}`}>
              <div className={`flex items-center space-x-4 ${isMinimized ? '' : 'w-full'}`}>
                  <div className="flex-shrink-0 w-8 h-8">
                    <AnimatedLogo />
                  </div>
                  {/* Conditionally render username/status */}
                  {!isMinimized && (
                    <div className="flex flex-col justify-center min-w-0 flex-1">
                      <p className="font-medium truncate">{userNickname || "Guest"}</p>
                      {getUserStatusText()}
                    </div>
                  )}
              </div>
          </div>

          {/* Beta Notice (only if not minimized) */}
          {!isMinimized && (
            <div className="mb-4 text-center">
                <span className="text-[10px] font-medium uppercase tracking-wide text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
                  We are currently in Beta
                </span>
            </div>
          )}

          {/* Navigation */}
          <nav className="space-y-1 flex-grow"> {/* Added flex-grow */}
            {allNavItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(item.href));
              const disabled = isFeatureLocked(item.href);

              return (
                <TooltipWrapper key={item.href} label={item.label} isMinimized={isMinimized}>
                  <div className="relative">
                    <motion.div
                      whileHover={disabled || isMinimized ? {} : { x: 5 }} // Disable hover move if minimized
                      onClick={(e) => {
                        if (disabled) {
                          e.preventDefault();
                          toast.error("Please complete setup first!", { id: "unlock-toast" });
                        } else {
                          handleNavigate(item.href);
                        }
                      }}
                      className={`
                        flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors cursor-pointer
                        ${isMinimized ? 'justify-center' : ''}
                        ${isActive
                          ? theme === 'dark'
                            ? 'bg-gray-700 text-white'
                            : 'bg-gradient-to-br from-emerald-500/30 to-green-400/20 text-emerald-700 font-medium' // Adjusted active style for light
                          : theme === 'dark'
                            ? 'hover:bg-gray-700 text-gray-300'
                            : 'hover:bg-gradient-to-br from-emerald-200/30 to-green-400/20 text-gray-700'
                        }
                        ${disabled
                          ? 'opacity-50 pointer-events-none'
                          : ''
                        }
                      `}
                      title={
                        disabled && !isMinimized // Only show title if not minimized
                          ? 'Please complete setup to unlock this feature'
                          : !isMinimized ? item.label : '' // Don't show title if minimized (tooltip does it)
                      }
                    >
                      {/* Icon */}
                      {React.cloneElement(item.icon, { size: 18, className: isActive && !isMinimized && theme === 'light' ? 'text-emerald-600' : '' })}

                      {/* Label (only if not minimized) */}
                      {!isMinimized && <span className="flex-1 whitespace-nowrap">{item.label}</span>}

                      {/* Lock Icon */}
                      {disabled && <Lock size={16} className={`text-gray-400 ${isMinimized ? 'absolute right-1 top-1' : ''}`} />}
                    </motion.div>
                  </div>
                </TooltipWrapper>
              );
            })}
          </nav>

          {/* Stats Section (only if not minimized and on correct page) */}
          {!isMinimized && pathname === '/smart_groceries' && stats && (
              <div className="mt-8 p-3 flex-shrink-0"> {/* Added flex-shrink-0 */}
                  <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
                  <div className="space-y-3">
                    {/* Stat Cards... */}
                    <div className={`${statCardClasses} ${theme === 'light' ? 'bg-gradient-to-r from-emerald-100 to-teal-100' : 'bg-gray-700/50'}`}>
                      <p className={`${statLabelClasses} ${theme === 'light' ? 'text-gray-700' : 'text-gray-400'}`}>Total Items</p>
                      <p className={`${statValueClasses} ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{stats.totalItems}</p>
                    </div>
                    <div className={`${statCardClasses} ${theme === 'light' ? 'bg-gradient-to-r from-emerald-100 to-teal-100' : 'bg-gray-700/50'}`}>
                      <p className={`${statLabelClasses} ${theme === 'light' ? 'text-gray-700' : 'text-gray-400'}`}>Total Price</p>
                      <p className={`${statValueClasses} ${theme === 'light' ? 'text-green-600' : 'text-green-400'}`}>
                        ${stats.totalPrice.toFixed(2)}
                      </p>
                    </div>
                    {stats.currentSessionSavings > 0 && (
                      <div className={`${statCardClasses} ${theme === 'light' ? 'bg-gradient-to-r from-lime-100 to-green-100' : 'bg-gray-700/50'}`}>
                          <p className={`${statLabelClasses} ${theme === 'light' ? 'text-gray-700' : 'text-gray-400'}`}>Session Savings</p>
                          <p className={`${statValueClasses} ${theme === 'light' ? 'text-lime-700' : 'text-lime-400'}`}>
                            ${stats.currentSessionSavings.toFixed(2)}
                          </p>
                      </div>
                    )}
                    {totalLifetimeSavings > 0 && (
                      <div className={`${statCardClasses} ${theme === 'light' ? 'bg-gradient-to-r from-cyan-100 to-blue-100' : 'bg-gray-700/50'}`}>
                          <p className={`${statLabelClasses} ${theme === 'light' ? 'text-gray-700' : 'text-gray-400'}`}>Estimated Savings</p>
                          <p className={`${statValueClasses} ${theme === 'light' ? 'text-cyan-700' : 'text-cyan-400'}`}>
                            ${totalLifetimeSavings.toFixed(2)}
                          </p>
                      </div>
                    )}
                  </div>
              </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}