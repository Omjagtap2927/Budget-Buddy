import React, { createContext, useContext, useReducer, useEffect } from 'react'
import { v4 as uuid } from 'uuid'

const AppContext = createContext()

const DEFAULT_CATEGORIES = [
  { id: 'food',      name: 'Food & Dining',  icon: '🍔', color: '#f97316', type: 'expense' },
  { id: 'rent',      name: 'Rent',           icon: '🏠', color: '#8b5cf6', type: 'expense' },
  { id: 'travel',    name: 'Travel',         icon: '✈️', color: '#06b6d4', type: 'expense' },
  { id: 'bills',     name: 'Bills',          icon: '⚡', color: '#eab308', type: 'expense' },
  { id: 'health',    name: 'Health',         icon: '💊', color: '#ef4444', type: 'expense' },
  { id: 'shopping',  name: 'Shopping',       icon: '🛍️', color: '#ec4899', type: 'expense' },
  { id: 'salary',    name: 'Salary',         icon: '💼', color: '#22c55e', type: 'income'  },
  { id: 'freelance', name: 'Freelance',      icon: '💻', color: '#3b82f6', type: 'income'  },
  { id: 'invest',    name: 'Investment',     icon: '📈', color: '#10b981', type: 'income'  },
]

const DEFAULT_ACCOUNTS = [
  { id: 'cash',   name: 'Cash',          icon: '💵', color: '#22c55e', balance: 0 },
  { id: 'bank',   name: 'Bank Account',  icon: '🏦', color: '#3b82f6', balance: 0 },
  { id: 'card',   name: 'Credit Card',   icon: '💳', color: '#8b5cf6', balance: 0 },
  { id: 'upi',    name: 'UPI / Wallet',  icon: '📱', color: '#f97316', balance: 0 },
]

const INITIAL_STATE = {
  transactions: [],
  accounts: DEFAULT_ACCOUNTS,
  categories: DEFAULT_CATEGORIES,
  budgets: [],
  goals: [],
  recurring: [],
  currency: 'INR',
  darkMode: false,
  pinLock: null,
  isLocked: false,
}

function load() {
  try {
    const s = localStorage.getItem('em_state')
    return s ? { ...INITIAL_STATE, ...JSON.parse(s), isLocked: !!JSON.parse(s).pinLock } : INITIAL_STATE
  } catch { return INITIAL_STATE }
}

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_TRANSACTION': {
      const tx = { ...action.payload, id: uuid(), createdAt: new Date().toISOString() }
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
      const txOut = { id: uuid(), type: 'transfer', amount, accountId: fromId, toAccountId: toId, date, note, categoryId: 'transfer', createdAt: new Date().toISOString() }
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
  const [state, dispatch] = useReducer(reducer, null, load)

  useEffect(() => {
    const { isLocked, ...toSave } = state
    localStorage.setItem('em_state', JSON.stringify(toSave))
    document.documentElement.classList.toggle('dark', state.darkMode)
  }, [state])

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
