import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency, filterByMonth, currentMonth, totalByType, getCategorySpend } from '../utils/helpers'
import { TrendingUp, TrendingDown, Wallet, Plus } from 'lucide-react'
import AddTransactionModal from '../components/AddTransactionModal'
import { format, parseISO } from 'date-fns'

export default function Dashboard() {
  const { state } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const month = currentMonth()
  const monthTxns = filterByMonth(state.transactions, month)
  const income  = totalByType(monthTxns, 'income')
  const expense = totalByType(monthTxns, 'expense')
  const totalBalance = state.accounts.reduce((s, a) => s + a.balance, 0)

  const recentTxns = state.transactions.slice(0, 8)

  const budgetAlerts = state.budgets.filter(b => {
    if (b.month !== month) return false
    const spent = getCategorySpend(state.transactions, b.categoryId, month)
    return spent / b.limit >= 0.8
  })

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Dashboard</h1>
          <p className="text-sm text-gray-500">{format(new Date(), 'MMMM yyyy')}</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="card text-center">
          <Wallet size={20} className="mx-auto text-blue-500 mb-1" />
          <p className="text-xs text-gray-500">Balance</p>
          <p className="font-bold text-sm">{formatCurrency(totalBalance, state.currency)}</p>
        </div>
        <div className="card text-center">
          <TrendingUp size={20} className="mx-auto text-green-500 mb-1" />
          <p className="text-xs text-gray-500">Income</p>
          <p className="font-bold text-sm text-green-600">{formatCurrency(income, state.currency)}</p>
        </div>
        <div className="card text-center">
          <TrendingDown size={20} className="mx-auto text-red-500 mb-1" />
          <p className="text-xs text-gray-500">Expense</p>
          <p className="font-bold text-sm text-red-500">{formatCurrency(expense, state.currency)}</p>
        </div>
      </div>

      {/* Budget Alerts */}
      {budgetAlerts.length > 0 && (
        <div className="mb-4 flex flex-col gap-2">
          {budgetAlerts.map(b => {
            const cat = state.categories.find(c => c.id === b.categoryId)
            const spent = getCategorySpend(state.transactions, b.categoryId, month)
            const pct = Math.min(100, Math.round(spent / b.limit * 100))
            return (
              <div key={b.id} className="card border-l-4 border-orange-400 flex items-center gap-3 py-2">
                <span className="text-xl">{cat?.icon}</span>
                <div className="flex-1">
                  <p className="text-xs font-medium">{cat?.name} budget {pct >= 100 ? 'exceeded!' : `${pct}% used`}</p>
                  <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full mt-1">
                    <div className="h-full rounded-full bg-orange-400" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="text-xs text-orange-500 font-medium">{pct}%</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Accounts */}
      <div className="mb-6">
        <h2 className="font-semibold mb-3 text-sm text-gray-500 uppercase tracking-wide">Accounts</h2>
        <div className="grid grid-cols-2 gap-3">
          {state.accounts.map(a => (
            <div key={a.id} className="card flex items-center gap-3">
              <span className="text-2xl">{a.icon}</span>
              <div>
                <p className="text-xs text-gray-500">{a.name}</p>
                <p className="font-bold text-sm">{formatCurrency(a.balance, state.currency)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <h2 className="font-semibold mb-3 text-sm text-gray-500 uppercase tracking-wide">Recent Transactions</h2>
        {recentTxns.length === 0 ? (
          <div className="card text-center text-gray-400 py-10">No transactions yet. Tap + to add one!</div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentTxns.map(tx => {
              const cat = state.categories.find(c => c.id === tx.categoryId)
              const acc = state.accounts.find(a => a.id === tx.accountId)
              return (
                <div key={tx.id} className="card flex items-center gap-3 py-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: cat?.color + '22' }}>
                    {cat?.icon || '💸'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{cat?.name || tx.type}</p>
                    <p className="text-xs text-gray-400">{acc?.name} · {tx.paymentMode} · {tx.date}</p>
                    {tx.note && <p className="text-xs text-gray-400 truncate">{tx.note}</p>}
                  </div>
                  <span className={`font-bold text-sm ${tx.type === 'income' ? 'text-green-500' : tx.type === 'expense' ? 'text-red-500' : 'text-blue-500'}`}>
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '↔'}{formatCurrency(tx.amount, state.currency)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {showAdd && <AddTransactionModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}
