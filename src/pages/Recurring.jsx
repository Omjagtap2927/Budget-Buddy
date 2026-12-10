import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency, PAYMENT_MODES } from '../utils/helpers'
import { Plus, Trash2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import AddTransactionModal from '../components/AddTransactionModal'

const FREQUENCIES = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly']

export default function Recurring() {
  const { state, dispatch } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const [form, setForm] = useState({ name: '', amount: '', categoryId: '', accountId: state.accounts[0]?.id || '', frequency: 'Monthly', nextDate: format(new Date(), 'yyyy-MM-dd'), paymentMode: 'UPI', note: '' })

  function addRecurring(e) {
    e.preventDefault()
    if (!form.name || !form.amount || !form.categoryId) return toast.error('Fill required fields')
    dispatch({ type: 'ADD_RECURRING', payload: { ...form, amount: +form.amount } })
    toast.success('Recurring added!')
    setShowAdd(false)
  }

  function logNow(r) {
    dispatch({
      type: 'ADD_TRANSACTION',
      payload: { type: 'expense', amount: r.amount, categoryId: r.categoryId, accountId: r.accountId, paymentMode: r.paymentMode, date: format(new Date(), 'yyyy-MM-dd'), note: r.note || r.name, tags: ['recurring'] }
    })
    toast.success(`${r.name} logged!`)
  }

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Recurring</h1>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-1"><Plus size={14} />Add</button>
      </div>

      {state.recurring.length === 0 ? (
        <div className="card text-center text-gray-400 py-10">No recurring transactions. Add bills, EMIs, subscriptions!</div>
      ) : (
        <div className="flex flex-col gap-3">
          {state.recurring.map(r => {
            const cat = state.categories.find(c => c.id === r.categoryId)
            const acc = state.accounts.find(a => a.id === r.accountId)
            return (
              <div key={r.id} className="card flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: (cat?.color || '#888') + '22' }}>
                  {cat?.icon || '🔄'}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-gray-400">{r.frequency} · {acc?.name} · Next: {r.nextDate}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-red-500 text-sm">{formatCurrency(r.amount, state.currency)}</span>
                  <button onClick={() => logNow(r)} title="Log now" className="text-blue-400 hover:text-blue-600 p-1"><RefreshCw size={14} /></button>
                  <button onClick={() => { dispatch({ type: 'DELETE_RECURRING', id: r.id }); toast.success('Deleted') }} className="text-gray-300 hover:text-red-500 p-1"><Trash2 size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm max-h-[90vh] overflow-y-auto">
            <h2 className="font-semibold mb-4">Add Recurring Transaction</h2>
            <form onSubmit={addRecurring} className="flex flex-col gap-3">
              <input className="input" placeholder="Name (e.g. Netflix, Rent)" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <input className="input" type="number" placeholder="Amount" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <div>
                <label className="text-xs text-gray-500">Category</label>
                <select className="input" value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}>
                  <option value="">Select</option>
                  {state.categories.filter(c => c.type === 'expense').map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Account</label>
                <select className="input" value={form.accountId} onChange={e => setForm(f => ({ ...f, accountId: e.target.value }))}>
                  {state.accounts.map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Frequency</label>
                <select className="input" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}>
                  {FREQUENCIES.map(fr => <option key={fr}>{fr}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Next Due Date</label>
                <input className="input" type="date" value={form.nextDate} onChange={e => setForm(f => ({ ...f, nextDate: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Payment Mode</label>
                <select className="input" value={form.paymentMode} onChange={e => setForm(f => ({ ...f, paymentMode: e.target.value }))}>
                  {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <input className="input" placeholder="Note (optional)" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
