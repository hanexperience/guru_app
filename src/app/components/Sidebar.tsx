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
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import moment from 'moment';
import AnimatedLogo from './AnimatedLogo'; // 1. Import the AnimatedLogo

export interface SidebarStats {
  totalItems: number;
  totalPrice: number;
  predictedSavings: number;
}

interface SidebarProps {
  theme: 'dark' | 'light';
  stats?: SidebarStats;
}

const navItems = [
  { icon: <LayoutDashboard size={18} />, label: 'Dashboard', href: '/dashboard' },
  { icon: <ShoppingCart size={18} />, label: 'My Grocery Hub', href: '/smart_groceries' },
  { icon: <Heart size={18} />, label: 'Prep & Plate', href: '/nutrition_dashboard' },
  { icon: <Gift size={18} />, label: 'Rewards', href: '/rewards' },
  { icon: <Receipt size={18} />, label: 'My Journal', href: '/journeypage' },
];

export default function Sidebar({
  theme,
  stats,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [userNickname, setUserNickname] = useState('');
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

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
        <span className="flex items-center text-emerald-400 dark:text-emerald-300 font-medium text-xs">
          <Zap size={12} className="mr-1" /> Premium User
        </span>
      );
    } else if (subscriptionStatus === 'trialing' && daysLeft !== null) {
      if (daysLeft > 0) {
        return (
          <span className="flex items-center text-yellow-400 dark:text-yellow-300 font-medium text-xs">
            <Clock size={12} className="mr-1" /> Trial: {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
          </span>
        );
      } else {
        return (
          <span className="flex items-center text-red-400 dark:text-red-300 font-medium text-xs">
            <Zap size={12} className="mr-1" /> Trial Ended
          </span>
        );
      }
    } else if (subscriptionStatus === 'canceled') {
      return (
        <span className="flex items-center text-gray-500 dark:text-gray-400 text-xs">
          Canceled
        </span>
      );
    } else {
      return (
        <span className="flex items-center text-blue-400 dark:text-blue-300 font-medium text-xs">
          <Zap size={12} className="mr-1" /> Trial User
        </span>
      );
    }
  };

  const statCardClasses = 'bg-black/30 rounded-lg p-3';
  const statLabelClasses = 'text-sm text-gray-400';
  const statValueClasses = 'text-xl font-bold';

  return (
    <motion.div
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="hidden lg:block w-64 h-full backdrop-blur-md border-r"
      style={{
        backgroundColor:
          theme === 'dark'
            ? 'rgba(17, 24, 39, 0.7)'
            : 'rgba(255,255,255,0.7)',
      }}
    >
      <div className="p-4">
        <div className="flex items-center space-x-3 mb-8">
          {/* 2. Replaced the static icon with the AnimatedLogo component */}
          <div className="w-10 h-10">
            <AnimatedLogo />
          </div>
          <div>
            <p className="font-medium">{userNickname || "Guest"}</p>
            {getUserStatusText()}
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
                      router.push(item.href);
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
                  {item.icon}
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
              <div className={`${statCardClasses} bg-gradient-to-r from-emerald-100 to-teal-100`}>
                <p className={`${statLabelClasses} text-gray-700`}>Predicted Savings</p>
                <p className={`${statValueClasses} text-blue-400`}>
                  ${stats.predictedSavings.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}