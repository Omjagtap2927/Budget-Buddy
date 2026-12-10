import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency, getCategorySpend, currentMonth } from '../utils/helpers'
import { Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function Budgets() {
  const { state, dispatch } = useApp()
  const [month, setMonth] = useState(currentMonth())
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ categoryId: '', limit: '' })

  const monthBudgets = state.budgets.filter(b => b.month === month)

  function addBudget(e) {
    e.preventDefault()
    if (!form.categoryId || !form.limit) return toast.error('Fill all fields')
    dispatch({ type: 'SET_BUDGET', payload: { categoryId: form.categoryId, limit: +form.limit, month } })
    toast.success('Budget set!')
    setShowAdd(false)
    setForm({ categoryId: '', limit: '' })
  }

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Budgets</h1>
        <div className="flex gap-2">
          <input className="input w-36" type="month" value={month} onChange={e => setMonth(e.target.value)} />
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-1"><Plus size={14} />Set</button>
        </div>
      </div>

      {monthBudgets.length === 0 ? (
        <div className="card text-center text-gray-400 py-10">No budgets set for {format(new Date(month + '-01'), 'MMMM yyyy')}</div>
      ) : (
        <div className="flex flex-col gap-3">
          {monthBudgets.map(b => {
            const cat = state.categories.find(c => c.id === b.categoryId)
            const spent = getCategorySpend(state.transactions, b.categoryId, month)
            const pct = Math.min(100, Math.round(spent / b.limit * 100))
            const color = pct >= 100 ? '#ef4444' : pct >= 80 ? '#f97316' : '#22c55e'
            return (
              <div key={b.id} className="card">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{cat?.icon}</span>
                    <div>
                      <p className="font-medium">{cat?.name}</p>
                      <p className="text-xs text-gray-400">{formatCurrency(spent, state.currency)} of {formatCurrency(b.limit, state.currency)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm" style={{ color }}>{pct}%</span>
                    <button onClick={() => { dispatch({ type: 'DELETE_BUDGET', id: b.id }); toast.success('Deleted') }} className="text-gray-300 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
                </div>
                {pct >= 80 && (
                  <p className="text-xs mt-2" style={{ color }}>
                    {pct >= 100 ? '🚨 Budget exceeded!' : `⚠️ ${100 - pct}% remaining — approaching limit`}
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-1">Remaining: {formatCurrency(Math.max(0, b.limit - spent), state.currency)}</p>
              </div>
            )
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm">
            <h2 className="font-semibold mb-4">Set Budget for {format(new Date(month + '-01'), 'MMMM yyyy')}</h2>
            <form onSubmit={addBudget} className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-gray-500">Category</label>
                <select className="input" value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}>
                  <option value="">Select category</option>
                  {state.categories.filter(c => c.type === 'expense').map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Monthly Limit ({state.currency})</label>
                <input className="input" type="number" placeholder="e.g. 5000" value={form.limit} onChange={e => setForm(f => ({ ...f, limit: e.target.value }))} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Save Budget</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
