import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, PieChart, Wallet, Target, RefreshCw, Settings, Moon, Sun, Lock, LogOut } from 'lucide-react'
import { useApp } from '../context/AppContext'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Dashboard'    },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { to: '/analytics',  icon: PieChart,        label: 'Analytics'    },
  { to: '/accounts',   icon: Wallet,          label: 'Accounts'     },
  { to: '/budgets',    icon: Target,          label: 'Budgets'      },
  { to: '/goals',      icon: Target,          label: 'Goals'        },
  { to: '/recurring',  icon: RefreshCw,       label: 'Recurring'    },
  { to: '/settings',   icon: Settings,        label: 'Settings'     },
]

export default function Sidebar() {
  const { state, dispatch, user, signOut } = useApp()
  return (
    <aside className="hidden md:flex flex-col w-56 min-h-screen bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 p-4 gap-1">
      <div className="text-lg font-bold text-blue-600 mb-4 px-2">💰 Budget Buddy</div>
      {NAV.map(({ to, icon: Icon, label }) => (
        <NavLink key={to} to={to} end={to === '/'}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${isActive ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
          <Icon size={16} />{label}
        </NavLink>
      ))}
      <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800">
        {user && (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
            <button onClick={signOut} className="btn-ghost w-full text-xs text-red-500 flex items-center justify-center gap-1">
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <button onClick={() => dispatch({ type: 'TOGGLE_DARK' })} className="btn-ghost flex-1 flex items-center justify-center">
            {state.darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {state.pinLock && (
            <button onClick={() => dispatch({ type: 'LOCK' })} className="btn-ghost flex-1 flex items-center justify-center">
              <Lock size={16} />
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
