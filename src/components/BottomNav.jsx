import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, PieChart, Wallet, Settings } from 'lucide-react'

const NAV = [
  { to: '/',             icon: LayoutDashboard, label: 'Home'     },
  { to: '/transactions', icon: ArrowLeftRight,  label: 'Txns'     },
  { to: '/analytics',    icon: PieChart,        label: 'Charts'   },
  { to: '/accounts',     icon: Wallet,          label: 'Accounts' },
  { to: '/settings',     icon: Settings,        label: 'Settings' },
]

export default function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex z-50">
      {NAV.map(({ to, icon: Icon, label }) => (
        <NavLink key={to} to={to} end={to === '/'}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center py-2 text-xs gap-0.5 ${isActive ? 'text-blue-600' : 'text-gray-500 dark:text-gray-400'}`}>
          <Icon size={20} />{label}
        </NavLink>
      ))}
    </nav>
  )
}
