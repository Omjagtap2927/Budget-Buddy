import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function PrivateRoute() {
  const { user, isAuthLoading, signOut } = useApp()

  // While auth state is still being determined, show nothing (or a loader)
  if (isAuthLoading) return null

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}