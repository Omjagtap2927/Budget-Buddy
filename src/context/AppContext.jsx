import React, { createContext, useContext, useReducer, useState, useEffect, useRef, useCallback } from 'react'
import { v4 as uuid } from 'uuid'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import toast from 'react-hot-toast'

const AppContext = createContext()

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining',  icon: '🍔', color: '#f97316', type: 'expense' },
  { name: 'Rent',           icon: '🏠', color: '#8b5cf6', type: 'expense' },
  { name: 'Travel',         icon: '✈️', color: '#06b6d4', type: 'expense' },
  { name: 'Bills',          icon: '⚡', color: '#eab308', type: 'expense' },
  { name: 'Health',         icon: '💊', color: '#ef4444', type: 'expense' },
  { name: 'Shopping',       icon: '🛍️', color: '#ec4899', type: 'expense' },
  { name: 'Salary',         icon: '💼', color: '#22c55e', type: 'income'  },
  { name: 'Freelance',      icon: '💻', color: '#3b82f6', type: 'income'  },
  { name: 'Investment',     icon: '📈', color: '#10b981', type: 'income'  },
]

const DEFAULT_ACCOUNTS = [
  { name: 'Cash',          icon: '💵', color: '#22c55e', balance: 0 },
  { name: 'Bank Account',  icon: '🏦', color: '#3b82f6', balance: 0 },
  { name: 'Credit Card',   icon: '💳', color: '#8b5cf6', balance: 0 },
  { name: 'UPI / Wallet',  icon: '📱', color: '#f97316', balance: 0 },
]

const INITIAL_STATE = {
  user: null,
  transactions: [],
  accounts: [],
  categories: [],
  budgets: [],
  goals: [],
  recurring: [],
  currency: 'INR',
  darkMode: false,
  pinLock: null,
  isLocked: false,
}

function loadPin() {
  try {
    const p = localStorage.getItem('em_pin')
    return p ? { pinLock: p } : {}
  } catch { return {} }
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.user }
    case 'LOAD_DATA': {
      const { profile, accounts, categories, transactions, budgets, goals, recurring } = action.payload
      return {
        ...INITIAL_STATE,
        pinLock: state.pinLock,
        isLocked: !!state.pinLock,
        user: state.user,
        currency: profile?.currency ?? 'INR',
        darkMode: profile?.dark_mode ?? false,
        accounts,
        categories,
        transactions,
        budgets,
        goals,
        recurring,
      }
    }
    case 'RESET':
      return { ...INITIAL_STATE, pinLock: state.pinLock }
    case 'ADD_TRANSACTION': {
      const tx = { ...action.payload, id: action.payload.id || uuid(), createdAt: new Date().toISOString() }
      const accounts = state.accounts.map(a => {
        if (a.id !== tx.accountId) return a
        const delta = tx.type === 'income' ? tx.amount : tx.type === 'expense' ? -tx.amount : 0
        return { ...a, balance: a.balance + delta }
      })
      return { ...state, transactions: [tx, ...state.transactions], accounts }
    }
    case 'DELETE_TRANSACTION': {
      const tx = state.transactions.find(t => t.id === action.id)
      const accounts = state.accounts.map(a => {
        if (!tx || a.id !== tx.accountId) return a
        const delta = tx.type === 'income' ? -tx.amount : tx.type === 'expense' ? tx.amount : 0
        return { ...a, balance: a.balance + delta }
      })
      return { ...state, transactions: state.transactions.filter(t => t.id !== action.id), accounts }
    }
    case 'ADD_ACCOUNT':
      return { ...state, accounts: [...state.accounts, { ...action.payload, id: uuid(), balance: 0 }] }
    case 'TRANSFER': {
      const { fromId, toId, amount, date, note } = action.payload
      const txOut = { id: action.payload.id || uuid(), type: 'transfer', amount, accountId: fromId, toAccountId: toId, date, note, categoryId: 'transfer', createdAt: new Date().toISOString() }
      const accounts = state.accounts.map(a => {
        if (a.id === fromId) return { ...a, balance: a.balance - amount }
        if (a.id === toId)   return { ...a, balance: a.balance + amount }
        return a
      })
      return { ...state, transactions: [txOut, ...state.transactions], accounts }
    }
    case 'SET_BUDGET': {
      const exists = state.budgets.find(b => b.categoryId === action.payload.categoryId && b.month === action.payload.month)
      const budgets = exists
        ? state.budgets.map(b => b.id === exists.id ? { ...b, ...action.payload } : b)
        : [...state.budgets, { ...action.payload, id: uuid() }]
      return { ...state, budgets }
    }
    case 'DELETE_BUDGET':
      return { ...state, budgets: state.budgets.filter(b => b.id !== action.id) }
    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, { ...action.payload, id: uuid(), saved: 0 }] }
    case 'UPDATE_GOAL':
      return { ...state, goals: state.goals.map(g => g.id === action.id ? { ...g, ...action.payload } : g) }
    case 'DELETE_GOAL':
      return { ...state, goals: state.goals.filter(g => g.id !== action.id) }
    case 'ADD_RECURRING':
      return { ...state, recurring: [...state.recurring, { ...action.payload, id: uuid() }] }
    case 'DELETE_RECURRING':
      return { ...state, recurring: state.recurring.filter(r => r.id !== action.id) }
    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, { ...action.payload, id: uuid() }] }
    case 'SET_CURRENCY':
      return { ...state, currency: action.currency }
    case 'TOGGLE_DARK':
      return { ...state, darkMode: !state.darkMode }
    case 'SET_PIN':
      return { ...state, pinLock: action.pin, isLocked: false }
    case 'UNLOCK':
      return { ...state, isLocked: false }
    case 'LOCK':
      return { ...state, isLocked: true }
    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, baseDispatch] = useReducer(reducer, null, () => ({ ...INITIAL_STATE, ...loadPin() }))
  const [isAuthLoading, setIsAuthLoading] = useState(true)
  const lastAction = useRef(null)
  const lastSyncedAction = useRef(null)
  const defaultSeedPromises = useRef(new Map())

  const dispatch = useCallback((action) => {
    const syncableAction = action.type === 'ADD_TRANSACTION' || action.type === 'TRANSFER'
      ? { ...action, payload: { ...action.payload, id: action.payload.id || uuid() } }
      : action
    lastAction.current = syncableAction
    baseDispatch(syncableAction)
  }, [baseDispatch])

  /* ---------- Supabase sync ---------- */

  async function writeAccountBalances() {
    await Promise.all(state.accounts.map(a =>
      supabase.from('accounts').update({ balance: a.balance }).eq('id', a.id)
    ))
  }

  async function syncToSupabase() {
    const action = lastAction.current
    if (!action || isAuthLoading || !state.user) return
    if (action.type === 'LOAD_DATA' || action.type === 'RESET' || action.type === 'SET_USER') return

    try {
      switch (action.type) {
        case 'ADD_TRANSACTION': {
          const tx = action.payload
          const { error } = await supabase.from('transactions').upsert({
            id: tx.id, user_id: state.user.id, type: tx.type, amount: tx.amount,
            account_id: tx.accountId, to_account_id: tx.toAccountId, category_id: tx.categoryId,
            date: tx.date, payment_mode: tx.paymentMode, note: tx.note, tags: tx.tags || [],
          }, { onConflict: 'id', ignoreDuplicates: true })
          if (error) throw error
          await writeAccountBalances()
          break
        }
        case 'DELETE_TRANSACTION': {
          const { data: tx } = await supabase.from('transactions').select('*').eq('id', action.id).maybeSingle()
          await supabase.from('transactions').delete().eq('id', action.id)
          if (tx) {
            const affected = new Set([tx.account_id, tx.to_account_id].filter(Boolean))
            await Promise.all([...affected].map(id =>
              supabase.from('accounts').update({ balance: state.accounts.find(a => a.id === id)?.balance ?? 0 }).eq('id', id)
            ))
          }
          break
        }
        case 'ADD_ACCOUNT': {
          const acc = action.payload
          await supabase.from('accounts').insert({
            id: acc.id, user_id: state.user.id, name: acc.name, icon: acc.icon, color: acc.color, balance: acc.balance || 0
          })
          break
        }
        case 'TRANSFER': {
          const tx = action.payload
          const { error } = await supabase.from('transactions').upsert({
            id: tx.id, user_id: state.user.id, type: 'transfer', amount: tx.amount,
            account_id: tx.accountId, to_account_id: tx.toAccountId, category_id: null,
            date: tx.date, payment_mode: null, note: tx.note, tags: [],
          }, { onConflict: 'id', ignoreDuplicates: true })
          if (error) throw error
          await writeAccountBalances()
          break
        }
        case 'SET_BUDGET': {
          const b = action.payload
          if (b.id) {
            await supabase.from('budgets').update({ "limit": b.limit }).eq('id', b.id)
          } else {
            await supabase.from('budgets').insert({
              user_id: state.user.id, category_id: b.categoryId, "limit": b.limit, month: b.month
            })
          }
          break
        }
        case 'DELETE_BUDGET':
          await supabase.from('budgets').delete().eq('id', action.id)
          break
        case 'ADD_GOAL':
          await supabase.from('goals').insert({ ...action.payload, user_id: state.user.id, saved: 0 })
          break
        case 'UPDATE_GOAL':
          await supabase.from('goals').update(action.payload).eq('id', action.id)
          break
        case 'DELETE_GOAL':
          await supabase.from('goals').delete().eq('id', action.id)
          break
        case 'ADD_RECURRING':
          await supabase.from('recurring').insert({ ...action.payload, user_id: state.user.id })
          break
        case 'DELETE_RECURRING':
          await supabase.from('recurring').delete().eq('id', action.id)
          break
        case 'ADD_CATEGORY': {
          const c = action.payload
          await supabase.from('categories').insert({ id: c.id, user_id: state.user.id, name: c.name, icon: c.icon, color: c.color, type: c.type })
          break
        }
        case 'SET_CURRENCY':
          await supabase.from('profiles').update({ currency: action.currency }).eq('id', state.user.id)
          break
        case 'TOGGLE_DARK':
          await supabase.from('profiles').update({ dark_mode: state.darkMode }).eq('id', state.user.id)
          break
        default:
          break
      }
    } catch (err) {
      toast.error('Cloud sync failed: ' + (err.message || 'unknown error'))
    }
  }

  useEffect(() => {
    const action = lastAction.current
    if (!action || action === lastSyncedAction.current) return
    lastSyncedAction.current = action
    let active = true
    syncToSupabase()
    return () => { active = false }
  }, [state, isAuthLoading])

  /* ---------- Auth + cloud data loading ---------- */

  async function loadFromSupabase(user) {
    try {
      const [profileRes, accountsRes, categoriesRes, transactionsRes, budgetsRes, goalsRes, recurringRes] =
        await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
          supabase.from('accounts').select('*').eq('user_id', user.id),
          supabase.from('categories').select('*').eq('user_id', user.id),
          supabase.from('transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('budgets').select('*').eq('user_id', user.id),
          supabase.from('goals').select('*').eq('user_id', user.id),
          supabase.from('recurring').select('*').eq('user_id', user.id),
        ])

      for (const res of [profileRes, accountsRes, categoriesRes, transactionsRes, budgetsRes, goalsRes, recurringRes]) {
        if (res.error) throw res.error
      }

      let profile = profileRes.data || { id: user.id, email: user.email, currency: 'INR', dark_mode: false, seeded: false }
      if (!profileRes.data) {
        const { error } = await supabase.from('profiles').insert(profile)
        if (error) throw error
      }

      let accounts = accountsRes.data || []
      let categories = categoriesRes.data || []

      // Seed default accounts & categories on first login if none exist
      if (accounts.length === 0 && categories.length === 0 && !profile.seeded) {
        let seedPromise = defaultSeedPromises.current.get(user.id)
        if (!seedPromise) {
          seedPromise = (async () => {
            const [aRes, cRes] = await Promise.all([
              supabase.from('accounts').insert(DEFAULT_ACCOUNTS.map(a => ({ user_id: user.id, name: a.name, icon: a.icon, color: a.color, balance: 0 }))).select(),
              supabase.from('categories').insert(DEFAULT_CATEGORIES.map(c => ({ user_id: user.id, name: c.name, icon: c.icon, color: c.color, type: c.type }))).select(),
            ])
            if (aRes.error) throw aRes.error
            if (cRes.error) throw cRes.error
            const { error } = await supabase.from('profiles').update({ seeded: true }).eq('id', user.id)
            if (error) throw error
            return { accounts: aRes.data || [], categories: cRes.data || [] }
          })()
          defaultSeedPromises.current.set(user.id, seedPromise)
          seedPromise.catch(() => defaultSeedPromises.current.delete(user.id))
        }
        const seededData = await seedPromise
        accounts = seededData.accounts
        categories = seededData.categories
      }

      dispatch({ type: 'LOAD_DATA', payload: {
        profile,
        accounts,
        categories,
        transactions: transactionsRes.data || [],
        budgets: budgetsRes.data || [],
        goals: goalsRes.data || [],
        recurring: recurringRes.data || [],
      }})
    } catch (err) {
      toast.error('Failed to load cloud data: ' + (err.message || 'unknown error'))
      dispatch({ type: 'LOAD_DATA', payload: { profile: { currency: 'INR', dark_mode: false }, accounts: [], categories: [], transactions: [], budgets: [], goals: [], recurring: [] } })
    }
  }

  async function refresh() {
    if (state.user) await loadFromSupabase(state.user)
  }

  useEffect(() => {
    let active = true

    // If Supabase is not configured (placeholder env values), skip auth entirely
    if (!isSupabaseConfigured) {
      setIsAuthLoading(false)
      return
    }

    // Timeout fallback: if Supabase auth doesn't respond within 5s,
    // stop showing the loading spinner so the user isn't stuck on a blank screen.
    const timeout = setTimeout(() => {
      if (active) {
        console.warn('Supabase auth timed out. Check your .env configuration.')
        setIsAuthLoading(false)
      }
    }, 5000)

    try {
      const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return
        clearTimeout(timeout)
        setIsAuthLoading(false)
        if (session?.user) {
          dispatch({ type: 'SET_USER', user: session.user })
          await loadFromSupabase(session.user)
        } else {
          dispatch({ type: 'RESET' })
        }
      })
      return () => {
        active = false
        clearTimeout(timeout)
        sub.subscription.unsubscribe()
      }
    } catch (err) {
      console.error('Failed to initialize Supabase auth:', err)
      clearTimeout(timeout)
      setIsAuthLoading(false)
      toast.error('Authentication unavailable. Please configure Supabase.')
    }
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
    // onAuthStateChange handles reset + redirect to /login
  }

  // Keep dark mode class in sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode)
  }, [state.darkMode])

  const value = {
    state,
    dispatch,
    user: state.user,
    isAuthLoading,
    signOut,
    refresh,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
