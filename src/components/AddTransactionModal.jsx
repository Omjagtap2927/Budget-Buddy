import React, { useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { PAYMENT_MODES } from '../utils/helpers'
import { X } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

function uniqueByName(items) {
  const seen = new Set()
  return items.filter(item => {
    const name = item.name.trim().toLowerCase()
    if (seen.has(name)) return false
    seen.add(name)
    return true
  })
}

export default function AddTransactionModal({ onClose }) {
  const { state, dispatch } = useApp()
  const [type, setType] = useState('expense')
  const submissionStarted = useRef(false)
  const [form, setForm] = useState({
    amount: '', categoryId: '', accountId: state.accounts[0]?.id || '',
    date: format(new Date(), 'yyyy-MM-dd'), paymentMode: 'UPI', note: '', tags: '',
  })

  const categories = uniqueByName(state.categories.filter(c => c.type === type))
  const accounts = uniqueByName(state.accounts)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function submit(e) {
    e.preventDefault()
    if (submissionStarted.current) return
    if (!form.amount || isNaN(form.amount) || +form.amount <= 0) return toast.error('Enter valid amount')
    if (!form.categoryId) return toast.error('Select a category')
    submissionStarted.current = true
    dispatch({
      type: 'ADD_TRANSACTION',
      payload: { ...form, amount: +form.amount, type, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) }
    })
    toast.success('Transaction added!')
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Add Transaction</h2>
          <button onClick={onClose} className="btn-ghost p-1"><X size={18} /></button>
        </div>

        {/* Type Toggle */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 mb-4">
          {['expense','income','transfer'].map(t => (
            <button key={t} onClick={() => setType(t)}
              className={`flex-1 py-1.5 rounded-lg text-sm font-medium capitalize ${type === t ? 'bg-white dark:bg-gray-700 shadow text-blue-600' : 'text-gray-500'}`}>
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Amount ({state.currency})</label>
            <input className="input text-2xl font-bold" type="number" placeholder="0" value={form.amount} onChange={e => set('amount', e.target.value)} />
          </div>

          {type !== 'transfer' && (
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Category</label>
              <div className="grid grid-cols-3 gap-2">
                {categories.map(c => (
                  <button type="button" key={c.id} onClick={() => set('categoryId', c.id)}
                    className={`flex flex-col items-center p-2 rounded-xl border text-xs gap-1 ${form.categoryId === c.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                    <span className="text-xl">{c.icon}</span>{c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Account</label>
              <select className="input" value={form.accountId} onChange={e => set('accountId', e.target.value)}>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
              </select>
            </div>
            {type === 'transfer' && (
              <div>
                <label className="text-xs text-gray-500 mb-1 block">To Account</label>
                <select className="input" value={form.toAccountId || ''} onChange={e => set('toAccountId', e.target.value)}>
                  {accounts.filter(a => a.id !== form.accountId).map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
                </select>
              </div>
            )}
            {type !== 'transfer' && (
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Payment Mode</label>
                <select className="input" value={form.paymentMode} onChange={e => set('paymentMode', e.target.value)}>
                  {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Date</label>
            <input className="input" type="date" value={form.date} onChange={e => set('date', e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Tags (comma separated)</label>
            <input className="input" placeholder="e.g. lunch, office" value={form.tags} onChange={e => set('tags', e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Note</label>
            <textarea className="input resize-none" rows={2} placeholder="Optional note..." value={form.note} onChange={e => set('note', e.target.value)} />
          </div>

          <button type="submit" className="btn-primary w-full py-3 text-base mt-1">
            {type === 'transfer' ? '↔ Transfer' : type === 'income' ? '+ Add Income' : '+ Add Expense'}
          </button>
        </form>
      </div>
    </div>
  )
}
