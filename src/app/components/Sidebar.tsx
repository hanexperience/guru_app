// components/Sidebar.tsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  ShoppingCart,
  Lock,
  Zap,
  Clock,
  X,
  ChevronRight,
  ChevronLeft,
  Crown,
  Search,
  Sparkles,
  Scale,
  BadgePercent,
  Calendar,
  List,
  ChefHat,
  UserCircle // Added for Guest Icon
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
  isLeanModestats?: SidebarStats;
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
  // 1. COOK SECTION (Nutrition Dashboard)
  {
    icon: <ChefHat size={24} />,
    label: 'Cook',
    href: '/nutrition_dashboard',
    description: 'Meal planning & Pantry',
    children: [
      { icon: <Calendar size={18} />, label: 'Meal Plan', href: '/nutrition_dashboard?view=plan' },
      { icon: <List size={18} />, label: 'Shopping List', href: '/nutrition_dashboard?view=shopping' },
      { icon: <ChefHat size={18} />, label: 'Pantry Manager', href: '/nutrition_dashboard?view=pantry' },
    ]
  },
  // 2. SAVE SECTION (Smart Groceries)
  { 
    icon: <ShoppingCart size={24} />, 
    label: 'Save', 
    href: '/smart_groceries?view=browse',
    description: 'Smart shopping lists',
    children: [
        { icon: <Sparkles size={18} />, label: 'For You', href: '/smart_groceries?view=predicted' },
        { icon: <Search size={18} />, label: 'Browse', href: '/smart_groceries?view=browse' },
        { icon: <BadgePercent size={18} />, label: 'Specials', href: '/smart_groceries?view=specials' },
        { icon: <Scale size={18} />, label: 'Compare', href: '/smart_groceries?view=compare' },
    ]
  },
];

const TooltipWrapper = ({ children, label, isMinimized }: any) => {
  if (!isMinimized) {
    return <>{children}</>; 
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
  const searchParams = useSearchParams(); 
  const { totalLifetimeSavings } = useCart();

  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(propsSubscriptionStatus || null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(propsTrialEndsAt || null);
  const [userNickname, setUserNickname] = useState(userName || '');
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(initialOnboardingComplete || false);
  const [isCreator, setIsCreator] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isGuest, setIsGuest] = useState(false); // --- 🟢 ADDED: Guest State

  // 1. CHECK LEAN MODE
  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';

  useEffect(() => {
    const fetchUserData = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        
        // --- 🟢 ADDED: Guest Check ---
        if (!session) {
            setIsGuest(true);
            return;
        }
        setIsGuest(false);
        // -----------------------------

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
    // --- 🟢 ADDED: Guest Status ---
    if (isGuest) {
        return <span className="flex items-center text-gray-500 font-medium text-sm"><UserCircle size={14} className="mr-1" /> Guest Mode</span>;
    }
    // ------------------------------

    if (subscriptionStatus === 'active') {
      return <span className="flex items-center text-emerald-400 dark:text-emerald-300 font-medium text-sm"><Zap size={14} className="mr-1" /> Premium User</span>;
    } else if (subscriptionStatus === 'trialing' && daysLeft !== null) {
        return <span className={`flex items-center font-medium text-sm ${daysLeft > 0 ? 'text-yellow-400' : 'text-red-400'}`}><Clock size={14} className="mr-1" /> {daysLeft > 0 ? `Trial: ${daysLeft} day(s)` : 'Trial Ended'}</span>;
    } else {
      // Note: "Trial User" here implies "Free Tier" or "Expired Trial"
      return <span className="flex items-center text-blue-400 dark:text-blue-300 font-medium text-sm"><Zap size={14} className="mr-1" /> Free Plan</span>;
    }
  };

  const handleNavigate = (href: string) => {
    router.push(href);
    if (onClose) onClose();
  };

  // --- 🟢 UPDATED: Unlocking Logic ---
  const isFeatureLocked = (href: string) => {
    // 1. Allow Guests to access the main dashboards (Cook & Save)
    if (isGuest) {
        if (href.startsWith('/nutrition_dashboard') || href.startsWith('/smart_groceries')) {
            return false; // Unlocked for guests
        }
        return true; // Lock everything else (like creator hub)
    }

    // 2. Allow Registered Users to access everything IF they completed onboarding
    // We removed the subscription check here because the individual pages now handle 
    // the "Freemium" gating (e.g., Auth Walls on features).
    if (!onboardingComplete) return true;

    return false;
  };

  const visibleNavItems = navItems;

  const allNavItems = (isCreator && !isLeanMode) 
    ? [...visibleNavItems, creatorNavItem] 
    : visibleNavItems;

  const statCardClasses = 'bg-black/30 rounded-lg p-3';
  const statLabelClasses = 'text-sm text-gray-400';
  const statValueClasses = 'text-xl font-bold';
  const sidebarVariants = {
    open: { width: 256, transition: { type: "spring", stiffness: 300, damping: 30 } },
    minimized: { width: 80, transition: { type: "spring", stiffness: 300, damping: 30 } } 
  };

  const NavItemRenderer = ({ item, isChild = false }: { item: any, isChild?: boolean }) => {
      
      const isActive = (() => {
          const [itemPath, itemQueryString] = item.href.split('?');
          
          if (item.aliases && item.aliases.includes(pathname)) return true;

          if (itemQueryString && isChild) {
             const itemParams = new URLSearchParams(itemQueryString);
             const targetView = itemParams.get('view');
             const currentView = searchParams?.get('view');
             return pathname === itemPath && currentView === targetView;
          }

          if (!isChild && pathname.startsWith(itemPath) && itemPath !== '/') {
              return true;
          }

          return pathname === item.href;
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
             {React.cloneElement(item.icon, { 
                size: isChild ? 18 : 20, 
                className: isActive && !isMinimized && theme === 'light' ? 'text-emerald-600' : '' 
            })}

            {!isMinimized && <span className="flex-1 whitespace-nowrap">{item.label}</span>}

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
                const [itemPath] = item.href.split('?');
                
                const isParentActive = pathname === itemPath || (itemPath !== '/' && pathname.startsWith(itemPath));

                return (
                  <React.Fragment key={item.href}>
                      <NavItemRenderer item={item} />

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

          {/* Stats */}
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