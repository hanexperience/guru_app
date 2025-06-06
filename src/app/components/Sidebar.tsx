import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter, usePathname } from 'next/navigation'
import {
  User,
  LayoutDashboard,
  ShoppingCart,
  Heart,
  Receipt,
  Gift,
  Lock,
  Zap, // Import Zap for premium icon
  Clock, // Import Clock for trial countdown icon
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import moment from 'moment' // Import moment for date calculations

export interface SidebarStats {
  totalItems: number
  totalPrice: number
  predictedSavings: number
}

interface SidebarProps {
  theme: 'dark' | 'light'
  // userName is now fetched internally by sidebar or can be passed if preferred
  stats?: SidebarStats

  // --------------------------------------------------------------------------------
}

const navItems = [
  { icon: <LayoutDashboard size={18} />, label: 'Dashboard', href: '/dashboard' },
  { icon: <ShoppingCart size={18} />,    label: 'My Grocery Hub', href: '/smart_groceries' },
  { icon: <Heart size={18} />,           label: 'Prep & Plate',     href: '/nutrition_dashboard' },
  { icon: <Gift size={18} />,            label: 'Rewards',          href: '/rewards' },
  { icon: <Receipt size={18} />,         label: 'Invoices',         href: '/invoices' },
]

export default function Sidebar({
  theme,
  stats,
}: SidebarProps) { // Removed userName from props as it will be fetched internally
  const router = useRouter()
  const pathname = usePathname()

  const [userNickname, setUserNickname] = useState('') // Changed to userNickname for clarity
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false)
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null); // State for subscription status
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);             // State for trial end date
  const [daysLeft, setDaysLeft] = useState<number | null>(null); // State for trial days left

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return // User is not logged in

      const userId = session.user.id

      // Fetch user profile data including nickname and subscription status
      const { data: userInfo, error: userError } = await supabase
        .from('users')
        .select('user_nickname, subscription_status, trial_ends_at') // Fetch subscription data
        .eq('user_id', userId)
        .maybeSingle()

      if (userError) {
        console.error("Error fetching user info for sidebar:", userError.message);
      } else if (userInfo) {
        setUserNickname(userInfo.user_nickname ?? ''); // Update nickname
        setSubscriptionStatus(userInfo.subscription_status || null);
        setTrialEndsAt(userInfo.trial_ends_at || null);
      }

      // Check if user has uploaded any invoices
      const invoiceCountRes = await supabase
        .from('invoices')
        .select('id', { head: true, count: 'exact' })
        .eq('user_id', userId)

      const count = invoiceCountRes.count ?? 0
      setHasUploadedInvoices(count > 0)
    })
  }, []) // Empty dependency array means this runs once on component mount

  // Effect to calculate trial days left whenever subscription status or trial end date changes
  useEffect(() => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setDaysLeft(diffDays >= 0 ? diffDays : 0); // Ensure it's not negative
    } else {
      setDaysLeft(null); // Reset if not trialing or if trial ends date is missing
    }
  }, [subscriptionStatus, trialEndsAt]);

  // Determine the user's status text (consistent across all pages)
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
      } else { // Trial ended (daysLeft <= 0)
        return (
          <span className="flex items-center text-red-400 dark:text-red-300 font-medium text-xs">
            <Zap size={12} className="mr-1" /> Trial Ended
          </span>
        );
      }
    } else if (subscriptionStatus === 'canceled' ) { // Explicitly handle canceled
      return (
        <span className="flex items-center text-gray-500 dark:text-gray-400 text-xs">
          Canceled
        </span>
      );
    }
    else { // This covers 'inactive' or null status
      return (
        <span className="flex items-center text-blue-400 dark:text-blue-300 font-medium text-xs">
          <Zap size={12} className="mr-1" /> Trial User
        </span>
      );
    }
  };



  const statCardClasses = 'bg-black/30 rounded-lg p-3'
  const statLabelClasses = 'text-sm text-gray-400'
  const statValueClasses = 'text-xl font-bold'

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
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
            <User size={24} />
          </div>
          <div>
            {/* Display the fetched userNickname or a default */}
            <p className="font-medium">{userNickname || "Guest"}</p>
            {/* Display the determined status */}
            {getUserStatusText()}
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href))

            // Disable sections based on subscription status or invoice upload
            // Only disable if NOT already active or trialing
            const isPremiumFeature = [].includes(item.href);
            const isSubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'trialing';

            // Only disable if not already a premium user/trial AND it's a premium feature
            const disabledBySubscription = isPremiumFeature && !isSubscribed;

            // Also disable if no invoices uploaded (except for dashboard & invoices)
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
                      e.preventDefault()
                      // Optional: Alert user why it's disabled
                      if (disabledBySubscription) {
                        alert("Upgrade to Premium to access this feature!");
                      } else if (disabledByInvoices) {
                        alert("Upload invoices to unlock this section!");
                      }
                    } else {
                      router.push(item.href)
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
            )
          })}
        </nav>

        {/* Conditional rendering for Shopping Stats - only for /smart_groceries */}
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
  )
}