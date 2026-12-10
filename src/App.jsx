import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AppProvider, useApp } from './context/AppContext'
import Sidebar from './components/Sidebar'
import BottomNav from './components/BottomNav'
import LockScreen from './components/LockScreen'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Analytics from './pages/Analytics'
import Accounts from './pages/Accounts'
import Budgets from './pages/Budgets'
import Goals from './pages/Goals'
import Recurring from './pages/Recurring'
import Settings from './pages/Settings'

function AppLayout() {
  const { state } = useApp()
  if (state.isLocked) return <LockScreen />
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="/"             element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/analytics"    element={<Analytics />} />
          <Route path="/accounts"     element={<Accounts />} />
          <Route path="/budgets"      element={<Budgets />} />
          <Route path="/goals"        element={<Goals />} />
          <Route path="/recurring"    element={<Recurring />} />
          <Route path="/settings"     element={<Settings />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout />
        <Toaster position="top-center" toastOptions={{ className: 'dark:bg-gray-800 dark:text-white text-sm' }} />
      </BrowserRouter>
    </AppProvider>
  )
}
