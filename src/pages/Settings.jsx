import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import { CURRENCIES } from '../utils/helpers'
import { Moon, Sun, Lock, Download, Upload, Plus, LogOut } from 'lucide-react'
import toast from 'react-hot-toast'

const CAT_ICONS = ['🍔','🏠','✈️','⚡','💊','🛍️','🎮','📚','🐾','🎬','🍺','🏋️','💄','🔧','🎁','🌿']
const CAT_COLORS = ['#f97316','#8b5cf6','#06b6d4','#eab308','#ef4444','#ec4899','#22c55e','#3b82f6','#10b981','#f43f5e']

export default function Settings() {
  const { state, dispatch, user, signOut, refresh } = useApp()
  const [pinForm, setPinForm] = useState({ pin: '', confirm: '' })
  const [showCatForm, setShowCatForm] = useState(false)
  const [catForm, setCatForm] = useState({ name: '', icon: '🍔', color: '#f97316', type: 'expense' })
  const [migrating, setMigrating] = useState(false)

  function setPin(e) {
    e.preventDefault()
    if (pinForm.pin.length !== 4 || !/^\d{4}$/.test(pinForm.pin)) return toast.error('PIN must be 4 digits')
    if (pinForm.pin !== pinForm.confirm) return toast.error('PINs do not match')
    dispatch({ type: 'SET_PIN', pin: pinForm.pin })
    toast.success('PIN set!')
    setPinForm({ pin: '', confirm: '' })
  }

  function addCategory(e) {
    e.preventDefault()
    const name = catForm.name.trim()
    if (!name) return toast.error('Enter category name')
    if (state.categories.some(category =>
      category.name.trim().toLowerCase() === name.toLowerCase() && category.type === catForm.type
    )) {
      return toast.error('This category already exists')
    }
    dispatch({ type: 'ADD_CATEGORY', payload: { ...catForm, name } })
    toast.success('Category added!')
    setShowCatForm(false)
    setCatForm({ name: '', icon: '🍔', color: '#f97316', type: 'expense' })
  }

  async function migrateLocalData() {
    if (!user) return toast.error('Log in first')
    const raw = localStorage.getItem('em_state')
    if (!raw) return toast.error('No local data found to migrate')
    let parsed
    try { parsed = JSON.parse(raw) } catch { return toast.error('Invalid local data') }

    setMigrating(true)
    try {
      // 1) Accounts (id mapping: old local id -> new Supabase id)
      const accountMap = {}
      if (parsed.accounts?.length) {
        const { data: inserted, error: aErr } = await supabase.from('accounts').insert(
          parsed.accounts.map(a => ({ user_id: user.id, name: a.name, icon: a.icon, color: a.color, balance: a.balance || 0 }))
        ).select()
        if (aErr) throw aErr
        inserted?.forEach((row, i) => { accountMap[parsed.accounts[i].id] = row.id })
      }

      // 2) Categories
      const categoryMap = {}
      if (parsed.categories?.length) {
        const { data: inserted, error: cErr } = await supabase.from('categories').insert(
          parsed.categories.map(c => ({ user_id: user.id, name: c.name, icon: c.icon, color: c.color, type: c.type }))
        ).select()
        if (cErr) throw cErr
        inserted?.forEach((row, i) => { categoryMap[parsed.categories[i].id] = row.id })
      }

      // 3) Transactions
      if (parsed.transactions?.length) {
        const rows = parsed.transactions.map(t => ({
          user_id: user.id,
          type: t.type,
          amount: t.amount,
          account_id: accountMap[t.accountId] || null,
          to_account_id: t.toAccountId ? accountMap[t.toAccountId] : null,
          category_id: (t.categoryId === 'transfer' || !categoryMap[t.categoryId]) ? null : categoryMap[t.categoryId],
          date: t.date,
          payment_mode: t.paymentMode,
          note: t.note,
          tags: t.tags || [],
        }))
        const { error: tErr } = await supabase.from('transactions').insert(rows)
        if (tErr) throw tErr
      }

      // 4) Budgets (skip budgets whose category was not migrated)
      if (parsed.budgets?.length) {
        const budgetRows = parsed.budgets
          .filter(b => categoryMap[b.categoryId])
          .map(b => ({ user_id: user.id, category_id: categoryMap[b.categoryId], "limit": b.limit, month: b.month }))
        const { error: bErr } = await supabase.from('budgets').insert(budgetRows)
        if (bErr) throw bErr
      }

      // 5) Goals
      if (parsed.goals?.length) {
        const { error: gErr } = await supabase.from('goals').insert(
          parsed.goals.map(g => ({ user_id: user.id, name: g.name, target: g.target, saved: g.saved || 0, icon: g.icon, deadline: g.deadline }))
        )
        if (gErr) throw gErr
      }

      // 6) Recurring
      if (parsed.recurring?.length) {
        const { error: rErr } = await supabase.from('recurring').insert(
          parsed.recurring.map(r => ({ user_id: user.id, name: r.name, amount: r.amount, category_id: categoryMap[r.categoryId], account_id: accountMap[r.accountId] || null, frequency: r.frequency, next_date: r.nextDate, payment_mode: r.paymentMode, note: r.note }))
        )
        if (rErr) throw rErr
      }

      toast.success('Local data migrated to cloud!')
      await refresh()
    } catch (err) {
      toast.error('Migration failed: ' + (err.message || 'unknown error'))
    } finally {
      setMigrating(false)
    }
  }

  function exportData() {
    const data = localStorage.getItem('em_state')
    const a = document.createElement('a')
    a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(data)
    a.download = 'expense-manager-backup.json'
    a.click()
    toast.success('Data exported!')
  }

  function importData(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result)
        localStorage.setItem('em_state', JSON.stringify(parsed))
        toast.success('Data imported! Refreshing...')
        setTimeout(() => window.location.reload(), 1000)
      } catch { toast.error('Invalid backup file') }
    }
    reader.readAsText(file)
  }

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Settings</h1>
        {user && (
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs text-gray-500">Signed in as</p>
              <p className="text-sm font-medium truncate max-w-xs">{user.email}</p>
            </div>
            <button onClick={signOut} className="text-red-500 hover:text-red-700 dark:hover:text-red-400 text-sm flex items-center gap-1">
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </div>

      {/* Appearance */}
      <div className="card mb-4">
        <h2 className="font-semibold mb-3">Appearance</h2>
        <div className="flex items-center justify-between">
          <span className="text-sm">Dark Mode</span>
          <button onClick={() => dispatch({ type: 'TOGGLE_DARK' })} className={`w-12 h-6 rounded-full transition-colors ${state.darkMode ? 'bg-blue-600' : 'bg-gray-200'} relative`}>
            <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${state.darkMode ? 'left-7' : 'left-1'}`} />
          </button>
        </div>
      </div>

      {/* Currency */}
      <div className="card mb-4">
        <h2 className="font-semibold mb-3">Currency</h2>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(CURRENCIES).map(([code, { symbol }]) => (
            <button key={code} onClick={() => { dispatch({ type: 'SET_CURRENCY', currency: code }); toast.success(`Currency set to ${code}`) }}
              className={`p-3 rounded-xl border text-sm font-medium ${state.currency === code ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'border-gray-200 dark:border-gray-700'}`}>
              {symbol} {code}
            </button>
          ))}
        </div>
      </div>

      {/* PIN Lock */}
      <div className="card mb-4">
        <h2 className="font-semibold mb-3 flex items-center gap-2"><Lock size={16} /> App Lock (PIN)</h2>
        {state.pinLock ? (
          <div className="flex items-center justify-between">
            <p className="text-sm text-green-500">✓ PIN is set</p>
            <button onClick={() => { dispatch({ type: 'SET_PIN', pin: null }); toast.success('PIN removed') }} className="btn-ghost text-red-500 text-sm">Remove PIN</button>
          </div>
        ) : (
          <form onSubmit={setPin} className="flex flex-col gap-3">
            <input className="input" type="password" maxLength={4} placeholder="4-digit PIN" value={pinForm.pin} onChange={e => setPinForm(f => ({ ...f, pin: e.target.value }))} />
            <input className="input" type="password" maxLength={4} placeholder="Confirm PIN" value={pinForm.confirm} onChange={e => setPinForm(f => ({ ...f, confirm: e.target.value }))} />
            <button type="submit" className="btn-primary">Set PIN</button>
          </form>
        )}
      </div>

      {/* Custom Categories */}
      <div className="card mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Categories</h2>
          <button onClick={() => setShowCatForm(s => !s)} className="btn-ghost flex items-center gap-1 text-sm"><Plus size={14} />Add</button>
        </div>
        {showCatForm && (
          <form onSubmit={addCategory} className="flex flex-col gap-3 mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <input className="input" placeholder="Category name" value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} />
            <div className="flex gap-2">
              <select className="input flex-1" value={catForm.type} onChange={e => setCatForm(f => ({ ...f, type: e.target.value }))}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Icon</label>
              <div className="flex gap-1 flex-wrap">
                {CAT_ICONS.map(ic => <button type="button" key={ic} onClick={() => setCatForm(f => ({ ...f, icon: ic }))} className={`text-xl p-1 rounded ${catForm.icon === ic ? 'bg-blue-100 dark:bg-blue-900' : ''}`}>{ic}</button>)}
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Color</label>
              <div className="flex gap-2 flex-wrap">
                {CAT_COLORS.map(c => <button type="button" key={c} onClick={() => setCatForm(f => ({ ...f, color: c }))} className={`w-6 h-6 rounded-full border-2 ${catForm.color === c ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent'}`} style={{ background: c }} />)}
              </div>
            </div>
            <button type="submit" className="btn-primary">Add Category</button>
          </form>
        )}
        <div className="grid grid-cols-2 gap-2">
          {state.categories.map(c => (
            <div key={c.id} className="flex items-center gap-2 p-2 rounded-xl bg-gray-50 dark:bg-gray-800 text-sm">
              <span className="text-lg">{c.icon}</span>
              <span className="flex-1 truncate">{c.name}</span>
              <span className="badge text-xs" style={{ background: c.color + '22', color: c.color }}>{c.type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Data Management */}
      <div className="card">
        <h2 className="font-semibold mb-3">Data Management</h2>
        <div className="flex flex-col gap-2">
          <button onClick={exportData} className="btn-ghost flex items-center gap-2 justify-center border border-gray-200 dark:border-gray-700">
            <Download size={16} /> Export Backup (JSON)
          </button>
          <label className="btn-ghost flex items-center gap-2 justify-center border border-gray-200 dark:border-gray-700 cursor-pointer">
            <Upload size={16} /> Import Backup
            <input type="file" accept=".json" className="hidden" onChange={importData} />
          </label>
          <button onClick={migrateLocalData} disabled={migrating} className={`btn-ghost flex items-center gap-2 justify-center border border-blue-200 dark:border-blue-500/30 ${migrating ? 'opacity-60' : ''}`}>
            {migrating ? 'Migrating...' : 'Migrate Local Data to Cloud'}
          </button>
          <button onClick={() => signOut()} className="text-red-500 text-sm py-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl flex items-center gap-1 justify-center">
            <LogOut size={16} /> Logout
          </button>
          <button onClick={() => {
            if (confirm('Delete ALL data? This cannot be undone.')) {
              localStorage.removeItem('em_state')
              window.location.reload()
            }
          }} className="text-red-500 text-sm py-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl">
            🗑️ Clear All Data
          </button>
        </div>
      </div>
    </div>
  )
}
