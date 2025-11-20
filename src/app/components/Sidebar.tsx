// components/Sidebar.tsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Lock,
  Zap,
  Clock,
  X,
  ChevronRight,
  ChevronLeft,
  BookOpenText,
  Crown,
  Users,
  Heart,
  BookOpen,
  CornerDownRight,
  // --- NEW ICONS ---
  Search,
  Sparkles,
  Scale,
  BadgePercent
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import moment from 'moment';
import AnimatedLogo from '@/components/AnimatedLogo';
import { useCart } from '@/contexts/CartContext';
import * as Tooltip from '@radix-ui/react-tooltip';
import toast from 'react-hot-toast';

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

// --- UPDATED NAV ITEMS WITH HIERARCHY ---
export const navItems = [
  { 
    icon: <BookOpen size={24} />, 
    label: 'Cook', 
    href: '/cookbook', 
    description: 'Your personal recipes',
    children: [
      // ⭐️ CHANGED: href points to /personal to match tabs, aliases handles the root /cookbook
      { icon: <BookOpenText size={18} />, label: 'Cookbook', href: '/cookbook/personal', aliases: ['/cookbook'] },
      { icon: <Users size={18} />, label: 'Discover', href: '/cookbook/community' },
      { icon: <Heart size={18} />, label: 'Following', href: '/cookbook/following' },
    ]
  }, 
  { 
    icon: <ShoppingCart size={24} />, 
    label: 'Save', 
    href: '/smart_groceries', 
    description: 'Smart shopping lists',
    // --- NEW CHILDREN ADDED HERE ---
    children: [
        { icon: <Sparkles size={18} />, label: 'For You', href: '/smart_groceries?view=predicted' },
        { icon: <Search size={18} />, label: 'Browse', href: '/smart_groceries?view=browse' },
        { icon: <BadgePercent size={18} />, label: 'Specials', href: '/smart_groceries?view=specials' },
        { icon: <Scale size={18} />, label: 'Compare', href: '/smart_groceries?view=compare' },
    ]
  },
  //{ icon: <LayoutDashboard size={24} />, label: 'Dashboard', href: '/dashboard', description: 'Overview & insights' },
];

const TooltipWrapper = ({ children, label, isMinimized }: any) => {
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
            side="right"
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
  const searchParams = useSearchParams(); // --- NEW: To detect active view ---
  const { totalLifetimeSavings } = useCart();

  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(propsSubscriptionStatus || null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(propsTrialEndsAt || null);
  const [userNickname, setUserNickname] = useState(userName || '');
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(initialOnboardingComplete || false);
  const [isCreator, setIsCreator] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const userId = session.user.id;

        const [userPromise, creatorPromise, invoiceCountPromise] = [
            supabase.from('users').select('user_nickname, subscription_status, trial_ends_at, onboarding_complete').eq('user_id', userId).maybeSingle(),
            supabase.from('creators').select('is_verified').eq('user_id', userId).maybeSingle(),
            supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId)
        ];

        const [{ data: userInfo }, { data: creatorInfo }, invoiceCountRes] = await Promise.all([userPromise, creatorPromise, invoiceCountPromise]);

        if (userInfo) {
            setUserNickname(userInfo.user_nickname ?? '');
            setOnboardingComplete(userInfo.onboarding_complete || false);
            setSubscriptionStatus(userInfo.subscription_status || null);
            setTrialEndsAt(userInfo.trial_ends_at || null);
        }
        if (creatorInfo && creatorInfo.is_verified) setIsCreator(true);
        setHasUploadedInvoices((invoiceCountRes.count ?? 0) > 0);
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
      return <span className="flex items-center text-emerald-400 dark:text-emerald-300 font-medium text-sm"><Zap size={14} className="mr-1" /> Premium User</span>;
    } else if (subscriptionStatus === 'trialing' && daysLeft !== null) {
        return <span className={`flex items-center font-medium text-sm ${daysLeft > 0 ? 'text-yellow-400' : 'text-red-400'}`}><Clock size={14} className="mr-1" /> {daysLeft > 0 ? `Trial: ${daysLeft} day(s)` : 'Trial Ended'}</span>;
    } else {
      return <span className="flex items-center text-blue-400 dark:text-blue-300 font-medium text-sm"><Zap size={14} className="mr-1" /> Trial User</span>;
    }
  };

  const handleNavigate = (href: string) => {
    router.push(href);
    if (onClose) onClose();
  };

  const isFeatureLocked = (href: string) => {
    if (href === '/dashboard') return false; 
    // Check base path for locks, ignore query params
    const [baseHref] = href.split('?');
    const isSubscribed = (subscriptionStatus === 'active') || (subscriptionStatus === 'trialing' && (daysLeft || 0) > 0);
    return !onboardingComplete || !isSubscribed;
  };

  const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;

  const statCardClasses = 'bg-black/30 rounded-lg p-3';
  const statLabelClasses = 'text-sm text-gray-400';
  const statValueClasses = 'text-xl font-bold';
  const sidebarVariants = {
    open: { width: 256, transition: { type: "spring", stiffness: 300, damping: 30 } },
    minimized: { width: 80, transition: { type: "spring", stiffness: 300, damping: 30 } } 
  };

  // --- Helper Component for Navigation Item ---
  const NavItemRenderer = ({ item, isChild = false }: { item: any, isChild?: boolean }) => {
      
      // --- MODIFIED ACTIVE CHECK ---
      // Checks if the current URL query param matches the item's href query param
      const isActive = (() => {
          const [path, query] = item.href.split('?');
          
          // 1. Check aliases for exact matches (e.g. /cookbook mapping to /cookbook/personal)
          if (item.aliases && item.aliases.includes(pathname)) {
            return true;
          }

          if (query) {
             const params = new URLSearchParams(query);
             const targetView = params.get('view');
             const currentView = searchParams?.get('view');
             
             // Must match path AND the specific view param
             return pathname === path && currentView === targetView;
          }

          // 2. Handle exact matches (e.g. for /cookbook root vs /cookbook/community)
          if (item.exact) {
             return pathname === item.href;
          }

          // 3. Default check for items without params
          return pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
      })();

      const disabled = isFeatureLocked(item.href);
      
      return (
        <TooltipWrapper key={item.href} label={item.label} isMinimized={isMinimized}>
          <motion.div
            whileHover={disabled || isMinimized ? {} : { x: 5 }}
            onClick={(e) => {
              if (disabled) {
                e.preventDefault();
                toast.error("Please complete setup first!", { id: "unlock-toast" });
              } else {
                handleNavigate(item.href);
              }
            }}
            className={`
              flex items-center space-x-3 rounded-lg transition-colors cursor-pointer
              ${isMinimized ? 'justify-center px-2 py-2' : 'px-3 py-2'}
              ${isChild && !isMinimized ? 'text-sm' : ''}
              ${isActive
                ? theme === 'dark'
                  ? 'bg-gray-700 text-white'
                  : 'bg-gradient-to-br from-emerald-500/30 to-green-400/20 text-emerald-700 font-medium'
                : theme === 'dark'
                  ? 'hover:bg-gray-700 text-gray-300'
                  : 'hover:bg-gradient-to-br from-emerald-200/30 to-green-400/20 text-gray-700'
              }
              ${disabled ? 'opacity-50 pointer-events-none' : ''}
            `}
          >
            {/* Icon */}
            {React.cloneElement(item.icon, { 
                size: isChild ? 18 : 20, 
                className: isActive && !isMinimized && theme === 'light' ? 'text-emerald-600' : '' 
            })}

            {/* Label */}
            {!isMinimized && <span className="flex-1 whitespace-nowrap">{item.label}</span>}

            {/* Lock Icon */}
            {disabled && <Lock size={14} className={`text-gray-400 ${isMinimized ? 'absolute right-1 top-1' : ''}`} />}
          </motion.div>
        </TooltipWrapper>
      );
  };

  return (
    <motion.div
      variants={sidebarVariants}
      animate={isMinimized && !isMobileView ? "minimized" : "open"}
      initial={false}
      className={`h-full backdrop-blur-md border-r relative overflow-hidden flex flex-col ${isMobileView ? 'w-full fixed inset-0 z-50' : ''}`}
      style={{
        backgroundColor: theme === 'dark' ? 'rgba(17, 24, 39, 0.9)' : 'rgba(255, 255, 255, 0.9)',
        borderColor: theme === 'dark' ? 'rgba(55, 65, 81, 0.5)' : 'rgba(229, 231, 235, 0.5)'
      }}
    >
      {!isMobileView && (
        <button
          onClick={() => setIsMinimized(!isMinimized)}
          className={`absolute top-48 -right-2 z-10 p-1 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${
            theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600' : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-100'
          }`}
        >
          {isMinimized ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      )}

      {/* Header Section */}
      <div className={`p-4 ${isMobileView ? 'flex justify-between items-center border-b border-gray-200 dark:border-gray-700' : ''}`}>
         <div className={`flex items-center mb-6 ${isMinimized && !isMobileView ? 'justify-center' : ''}`}>
            <div className={`flex items-center space-x-4 ${isMinimized && !isMobileView ? '' : 'w-full'}`}>
                <div className="flex-shrink-0 w-8 h-8"><AnimatedLogo /></div>
                {(!isMinimized || isMobileView) && (
                  <div className="flex flex-col justify-center min-w-0 flex-1">
                    <p className="font-medium truncate">{userNickname || "Guest"}</p>
                    {getUserStatusText()}
                  </div>
                )}
            </div>
         </div>
         {isMobileView && (
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"><X size={24} /></button>
         )}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
          {!isMinimized && (
            <div className="mb-4 text-center">
                <span className="text-[10px] font-medium uppercase tracking-wide text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">We are currently in Beta</span>
            </div>
          )}

          <nav className="space-y-2">
            {allNavItems.map((item) => {
                // 1. Check if this parent item is currently selected/active
                const isParentActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

                return (
                  <React.Fragment key={item.href}>
                      {/* Parent Item */}
                      <NavItemRenderer item={item} />

                      {/* Children Items: Only show if Parent is Active AND not minimized */}
                      {item.children && !isMinimized && isParentActive && (
                          <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="ml-3 pl-3 border-l-2 border-gray-200 dark:border-gray-700/50 space-y-1 mt-1 mb-2"
                          >
                              {item.children.map((child: any) => (
                                  <NavItemRenderer key={child.href} item={child} isChild={true} />
                              ))}
                          </motion.div>
                      )}
                  </React.Fragment>
                );
            })}
          </nav>

          {/* Stats (Keep existing logic) */}
          {!isMinimized && pathname === '/smart_groceries' && stats && (
              <div className="mt-8 p-3">
                  <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
                  <div className="space-y-3">
                     <div className={`${statCardClasses} ${theme === 'light' ? 'bg-gradient-to-r from-emerald-100 to-teal-100' : 'bg-gray-700/50'}`}>
                        <p className={`${statLabelClasses} ${theme === 'light' ? 'text-gray-700' : 'text-gray-400'}`}>Total Items</p>
                        <p className={`${statValueClasses} ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{stats.totalItems}</p>
                     </div>
                     <div className={`${statCardClasses} ${theme === 'light' ? 'bg-gradient-to-r from-emerald-100 to-teal-100' : 'bg-gray-700/50'}`}>
                        <p className={`${statLabelClasses} ${theme === 'light' ? 'text-gray-700' : 'text-gray-400'}`}>Total Price</p>
                        <p className={`${statValueClasses} ${theme === 'light' ? 'text-green-600' : 'text-green-400'}`}>${stats.totalPrice.toFixed(2)}</p>
                     </div>
                  </div>
              </div>
          )}
      </div>
    </motion.div>
  );
}