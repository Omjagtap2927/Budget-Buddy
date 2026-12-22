import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth, isSupabaseConfigured } from '../context/AuthContext'
import { Mail, Lock, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const navigate = useNavigate()
  const { signUp, signIn, loading, isAuthenticated } = useAuth()
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [form, setForm] = useState({ email: '', password: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  if (isAuthenticated) {
    navigate('/')
    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.email || !form.password) return toast.error('Enter email and password')

    // Pre-flight check: Supabase must be configured
    if (!isSupabaseConfigured) {
      return toast.error(
        'Supabase not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (copy from .env.example).'
      )
    }

    setIsSubmitting(true)
    try {
      if (mode === 'signin') {
        await signIn(form.email, form.password)
        toast.success('Welcome back!')
      } else {
        await signUp(form.email, form.password)
        toast.success('Account created! Check your email to confirm if verification is enabled.')
      }
      navigate('/')
    } catch (err) {
      toast.error(err.message || 'Authentication failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="card w-full max-w-md">
        <div className="text-center mb-6">
          <span className="text-2xl font-bold text-blue-600">💰 Budget Buddy</span>
          <h2 className="text-xl font-bold mt-2">{mode === 'signin' ? 'Welcome back' : 'Create account'}</h2>
          <p className="text-sm text-gray-500">{mode === 'signin' ? 'Sign in to your account' : 'Join Budget Buddy today'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Email address</label>
            <div className="flex items-center gap-2 input">
              <Mail size={16} className="text-gray-400 shrink-0" />
              <input className="flex-1 pl-1" type="email" placeholder="you@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Password</label>
            <div className="flex items-center gap-2 input">
              <Lock size={16} className="text-gray-400 shrink-0" />
              <input className="flex-1 pl-1" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </div>
          </div>
          <button type="submit" disabled={isSubmitting} className={`btn-primary w-full py-3 ${isSubmitting ? 'opacity-80 cursor-not-allowed' : ''}`}>
            <span className={`flex items-center gap-2 ${isSubmitting ? 'hidden' : 'inline'}`}>
              <ArrowRight size={14} /> {mode === 'signin' ? 'Sign In' : 'Sign Up'}
            </span>
            {isSubmitting && 'Signing in...'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800 text-center">
          {mode === 'signin' ? (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Don't have an account?{' '}
              <button onClick={() => setMode('signup')} className="text-blue-600 hover:underline font-medium">Sign up</button>
            </p>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Already have an account?{' '}
              <button onClick={() => setMode('signin')} className="text-blue-600 hover:underline font-medium">Sign in</button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
