import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  ArrowLeftRight, LayoutDashboard, Lock, LogOut, Moon, PieChart, RefreshCw,
  Settings, Sun, Target, Wallet,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { to: '/analytics', icon: PieChart, label: 'Analytics' },
  { to: '/accounts', icon: Wallet, label: 'Accounts' },
  { to: '/budgets', icon: Target, label: 'Budgets' },
  { to: '/goals', icon: Target, label: 'Goals' },
  { to: '/recurring', icon: RefreshCw, label: 'Recurring' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function AppHeader() {
  const { state, dispatch, user, signOut } = useApp()

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
      <div className="mx-auto max-w-screen-2xl">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <span className="shrink-0 text-lg font-bold text-blue-600">💰 Budget Buddy</span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => dispatch({ type: 'TOGGLE_DARK' })}
              aria-label={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={state.darkMode ? 'Light mode' : 'Dark mode'}
              className="btn-ghost flex items-center justify-center"
            >
              {state.darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {state.pinLock && (
              <button
                onClick={() => dispatch({ type: 'LOCK' })}
                aria-label="Lock app"
                title="Lock app"
                className="btn-ghost flex items-center justify-center"
              >
                <Lock size={16} />
              </button>
            )}
            {user && (
              <button
                onClick={signOut}
                className="btn-ghost flex items-center gap-1 text-xs text-red-500"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            )}
          </div>
        </div>
        <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto px-2 pb-2">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30'
                    : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
