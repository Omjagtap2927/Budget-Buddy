import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../utils/helpers'
import { Plus, ArrowLeftRight, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import exportTransfersPdf from '../utils/exportTransfersPdf'

const ICONS = ['💵','🏦','💳','📱','💰','🏧','💎','🪙']
const COLORS = ['#22c55e','#3b82f6','#8b5cf6','#f97316','#ef4444','#06b6d4','#eab308','#ec4899']

export default function Accounts() {
  const { state, dispatch } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [showTransfer, setShowTransfer] = useState(false)
  const [form, setForm] = useState({ name: '', icon: '💵', color: '#22c55e', initialBalance: '' })
  const [transfer, setTransfer] = useState({ fromId: '', toId: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), note: '' })

  function addAccount(e) {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) return toast.error('Enter account name')
    if (state.accounts.some(account => account.name.trim().toLowerCase() === name.toLowerCase())) {
      return toast.error('An account with this name already exists')
    }
    dispatch({ type: 'ADD_ACCOUNT', payload: { ...form, name, balance: +form.initialBalance || 0 } })
    toast.success('Account added!')
    setShowAdd(false)
    setForm({ name: '', icon: '💵', color: '#22c55e', initialBalance: '' })
  }

  function doTransfer(e) {
    e.preventDefault()
    if (!transfer.fromId || !transfer.toId) return toast.error('Select accounts')
    if (transfer.fromId === transfer.toId) return toast.error('Same account!')
    if (!transfer.amount || +transfer.amount <= 0) return toast.error('Enter valid amount')
    dispatch({ type: 'TRANSFER', payload: { ...transfer, amount: +transfer.amount } })
    toast.success('Transfer done!')
    setShowTransfer(false)
  }

  function exportTransferPdf() {
    const transfers = state.transactions.filter(transaction => transaction.type === 'transfer')
    if (transfers.length === 0) {
      return toast.error('No transfers to export')
    }
    try {
      exportTransfersPdf({
        transactions: transfers,
        accounts: state.accounts,
        currency: state.currency,
        userEmail: state.user?.email || '',
      })
      toast.success('Transfer PDF downloaded')
    } catch (error) {
      console.error('Failed to export transfer PDF:', error)
      toast.error(`PDF export failed: ${error.message || 'unknown error'}`)
    }
  }

  const totalBalance = state.accounts.reduce((s, a) => s + a.balance, 0)

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Accounts</h1>
        <div className="flex gap-2">
          <button onClick={exportTransferPdf} className="btn-ghost flex items-center gap-1 text-sm"><Download size={14} />Transfer PDF</button>
          <button onClick={() => setShowTransfer(true)} className="btn-ghost flex items-center gap-1 text-sm"><ArrowLeftRight size={14} />Transfer</button>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-1"><Plus size={14} />Add</button>
        </div>
      </div>

      <div className="card mb-6 text-center">
        <p className="text-sm text-gray-500">Total Net Worth</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(totalBalance, state.currency)}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {state.accounts.map(a => {
          const txns = state.transactions.filter(t => t.accountId === a.id)
          return (
            <div key={a.id} className="card flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ background: a.color + '22' }}>
                {a.icon}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{a.name}</p>
                <p className="text-xs text-gray-400">{txns.length} transactions</p>
              </div>
              <div className="text-right">
                <p className={`font-bold ${a.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatCurrency(a.balance, state.currency)}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Add Account Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm">
            <h2 className="font-semibold mb-4">Add Account</h2>
            <form onSubmit={addAccount} className="flex flex-col gap-3">
              <input className="input" placeholder="Account name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Icon</label>
                <div className="flex gap-2 flex-wrap">
                  {ICONS.map(ic => <button type="button" key={ic} onClick={() => setForm(f => ({ ...f, icon: ic }))} className={`text-2xl p-1 rounded-lg ${form.icon === ic ? 'bg-blue-100 dark:bg-blue-900' : ''}`}>{ic}</button>)}
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c => <button type="button" key={c} onClick={() => setForm(f => ({ ...f, color: c }))} className={`w-7 h-7 rounded-full border-2 ${form.color === c ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent'}`} style={{ background: c }} />)}
                </div>
              </div>
              <input className="input" type="number" placeholder="Initial balance (optional)" value={form.initialBalance} onChange={e => setForm(f => ({ ...f, initialBalance: e.target.value }))} />
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Add Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransfer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm">
            <h2 className="font-semibold mb-4">Transfer Between Accounts</h2>
            <form onSubmit={doTransfer} className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-gray-500">From</label>
                <select className="input" value={transfer.fromId} onChange={e => setTransfer(t => ({ ...t, fromId: e.target.value }))}>
                  <option value="">Select account</option>
                  {state.accounts.map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">To</label>
                <select className="input" value={transfer.toId} onChange={e => setTransfer(t => ({ ...t, toId: e.target.value }))}>
                  <option value="">Select account</option>
                  {state.accounts.map(a => <option key={a.id} value={a.id}>{a.icon} {a.name}</option>)}
                </select>
              </div>
              <input className="input" type="number" placeholder="Amount" value={transfer.amount} onChange={e => setTransfer(t => ({ ...t, amount: e.target.value }))} />
              <input className="input" type="date" value={transfer.date} onChange={e => setTransfer(t => ({ ...t, date: e.target.value }))} />
              <input className="input" placeholder="Note (optional)" value={transfer.note} onChange={e => setTransfer(t => ({ ...t, note: e.target.value }))} />
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowTransfer(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
