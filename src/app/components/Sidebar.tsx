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
  Lock
} from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

export interface SidebarStats {
  totalItems: number
  totalPrice: number
  predictedSavings: number
}

interface SidebarProps {
  theme: 'dark' | 'light'
  userName: string
  stats?: SidebarStats
}

const navItems = [
  { icon: <LayoutDashboard size={18} />, label: 'Dashboard', href: '/dashboard' },
  { icon: <ShoppingCart size={18} />,    label: 'My Grocery Hub', href: '/smart_groceries' },
  { icon: <Heart size={18} />,           label: 'Prep & Plate',     href: '/nutrition_dashboard' },
  { icon: <Gift size={18} />,            label: 'Rewards',          href: '/rewards' },
  { icon: <Receipt size={18} />,         label: 'Invoices',         href: '/invoices' },
]

export default function Sidebar({
  theme,
  userName,
  stats,
}: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const [nickname, setNickname] = useState('')
  const [hasUploadedInvoices, setHasUploadedInvoices] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return
      const userId = session.user.id

      // fetch nickname
      const { data: userInfo } = await supabase
        .from('users')
        .select('user_nickname')
        .eq('user_id', userId)
        .maybeSingle()

      setNickname(userInfo?.user_nickname ?? '')

      // check if user has uploaded any invoices
      const invoiceCountRes = await supabase
        .from('invoices')
        .select('id', { head: true, count: 'exact' })
        .eq('user_id', userId)

      const count = invoiceCountRes.count ?? 0
      setHasUploadedInvoices(count > 0)
    })
  }, [])

  const statCardClasses  = 'bg-black/30 rounded-lg p-3'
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
            <p className="font-medium">{userName}</p>
            <p className="text-xs text-gray-400">{nickname}</p>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href))

            // disable sections until invoices are uploaded—always allow Dashboard & Invoices
            const disabled =
              item.href !== '/dashboard' &&
           
              !hasUploadedInvoices

            return (
              <div key={item.href} className="relative">
                <motion.div
                  whileHover={disabled ? {} : { x: 5 }}
                  onClick={(e) => {
                    if (disabled) {
                      e.preventDefault()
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
                    disabled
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
