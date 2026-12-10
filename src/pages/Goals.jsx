import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../utils/helpers'
import { Plus, Trash2, PlusCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Goals() {
  const { state, dispatch } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [addingTo, setAddingTo] = useState(null)
  const [form, setForm] = useState({ name: '', target: '', icon: '🎯', deadline: '' })
  const [addAmount, setAddAmount] = useState('')

  function addGoal(e) {
    e.preventDefault()
    if (!form.name || !form.target) return toast.error('Fill required fields')
    dispatch({ type: 'ADD_GOAL', payload: { ...form, target: +form.target } })
    toast.success('Goal created!')
    setShowAdd(false)
    setForm({ name: '', target: '', icon: '🎯', deadline: '' })
  }

  function contribute(goalId) {
    const amt = +addAmount
    if (!amt || amt <= 0) return toast.error('Enter valid amount')
    const goal = state.goals.find(g => g.id === goalId)
    dispatch({ type: 'UPDATE_GOAL', id: goalId, payload: { saved: Math.min(goal.target, goal.saved + amt) } })
    toast.success('Added to goal!')
    setAddingTo(null)
    setAddAmount('')
  }

  const GOAL_ICONS = ['🎯','🏖️','🚗','🏠','💻','📱','✈️','💍','🎓','🏋️','🎸','🌍']

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Savings Goals</h1>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-1"><Plus size={14} />New Goal</button>
      </div>

      {state.goals.length === 0 ? (
        <div className="card text-center text-gray-400 py-10">No goals yet. Create one to start saving!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.goals.map(g => {
            const pct = Math.min(100, Math.round(g.saved / g.target * 100))
            const remaining = g.target - g.saved
            return (
              <div key={g.id} className="card">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{g.icon}</span>
                    <div>
                      <p className="font-semibold">{g.name}</p>
                      {g.deadline && <p className="text-xs text-gray-400">Target: {g.deadline}</p>}
                    </div>
                  </div>
                  <button onClick={() => { dispatch({ type: 'DELETE_GOAL', id: g.id }); toast.success('Deleted') }} className="text-gray-300 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-green-500 font-medium">{formatCurrency(g.saved, state.currency)}</span>
                  <span className="text-gray-400">of {formatCurrency(g.target, state.currency)}</span>
                </div>
                <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                  <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">{pct}% · {formatCurrency(remaining, state.currency)} to go</span>
                  {pct < 100 && (
                    <button onClick={() => setAddingTo(g.id)} className="text-blue-500 hover:text-blue-600 flex items-center gap-1 text-xs">
                      <PlusCircle size={14} /> Add
                    </button>
                  )}
                  {pct >= 100 && <span className="text-xs text-green-500 font-medium">🎉 Goal reached!</span>}
                </div>
                {addingTo === g.id && (
                  <div className="flex gap-2 mt-3">
                    <input className="input flex-1" type="number" placeholder="Amount" value={addAmount} onChange={e => setAddAmount(e.target.value)} />
                    <button onClick={() => contribute(g.id)} className="btn-primary">Add</button>
                    <button onClick={() => setAddingTo(null)} className="btn-ghost">✕</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm">
            <h2 className="font-semibold mb-4">New Savings Goal</h2>
            <form onSubmit={addGoal} className="flex flex-col gap-3">
              <input className="input" placeholder="Goal name (e.g. Vacation)" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <input className="input" type="number" placeholder={`Target amount (${state.currency})`} value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} />
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Icon</label>
                <div className="flex gap-2 flex-wrap">
                  {GOAL_ICONS.map(ic => <button type="button" key={ic} onClick={() => setForm(f => ({ ...f, icon: ic }))} className={`text-xl p-1 rounded-lg ${form.icon === ic ? 'bg-blue-100 dark:bg-blue-900' : ''}`}>{ic}</button>)}
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Target Date (optional)</label>
                <input className="input" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Create Goal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
