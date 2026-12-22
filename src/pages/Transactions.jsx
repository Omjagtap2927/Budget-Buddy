import React, { useState, useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../utils/helpers'
import { Search, Trash2, Plus, Filter, Download } from 'lucide-react'
import AddTransactionModal from '../components/AddTransactionModal'
import toast from 'react-hot-toast'
import { PAYMENT_MODES } from '../utils/helpers'
import exportMonthlyPdf from '../utils/exportMonthlyPdf'

export default function Transactions() {
  const { state, dispatch, user } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ type: '', categoryId: '', paymentMode: '', dateFrom: '', dateTo: '', amountMin: '', amountMax: '' })
  const [showFilters, setShowFilters] = useState(false)

  const filtered = useMemo(() => {
    return state.transactions.filter(tx => {
      const cat = state.categories.find(c => c.id === tx.categoryId)
      const acc = state.accounts.find(a => a.id === tx.accountId)
      const q = search.toLowerCase()
      if (q && !cat?.name.toLowerCase().includes(q) && !tx.note?.toLowerCase().includes(q) && !acc?.name.toLowerCase().includes(q) && !(tx.tags || []).some(t => t.toLowerCase().includes(q))) return false
      if (filters.type && tx.type !== filters.type) return false
      if (filters.categoryId && tx.categoryId !== filters.categoryId) return false
      if (filters.paymentMode && tx.paymentMode !== filters.paymentMode) return false
      if (filters.dateFrom && tx.date < filters.dateFrom) return false
      if (filters.dateTo && tx.date > filters.dateTo) return false
      if (filters.amountMin && tx.amount < +filters.amountMin) return false
      if (filters.amountMax && tx.amount > +filters.amountMax) return false
      return true
    })
  }, [state.transactions, state.categories, state.accounts, search, filters])

  function setF(k, v) { setFilters(f => ({ ...f, [k]: v })) }

  function deleteTransaction(id) {
    dispatch({ type: 'DELETE_TRANSACTION', id })
    toast.success('Deleted')
  }

  function exportCSV() {
    const rows = [['Date','Type','Category','Amount','Account','Payment Mode','Note','Tags']]
    filtered.forEach(tx => {
      const cat = state.categories.find(c => c.id === tx.categoryId)
      const acc = state.accounts.find(a => a.id === tx.accountId)
      rows.push([tx.date, tx.type, cat?.name || '', tx.amount, acc?.name || '', tx.paymentMode || '', tx.note || '', (tx.tags || []).join(';')])
    })
    const csv = rows.map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'transactions.csv'
    a.click()
    toast.success('Exported!')
  }

  function exportPdf() {
    try {
      exportMonthlyPdf({
        month: null,
        transactions: state.transactions,
        accounts: state.accounts,
        categories: state.categories,
        budgets: state.budgets,
        userEmail: user?.email || '',
        currency: state.currency,
      })
      toast.success('Transactions PDF downloaded')
    } catch (error) {
      console.error('Failed to export transactions PDF:', error)
      toast.error(`PDF export failed: ${error.message || 'unknown error'}`)
    }
  }

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Transactions</h1>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="btn-ghost text-xs">Export CSV</button>
          <button onClick={exportPdf} className="btn-ghost text-xs">Export PDF</button>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-1"><Plus size={14} />Add</button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input className="input pl-9" placeholder="Search by category, note, tag..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Filter Toggle */}
      <button onClick={() => setShowFilters(f => !f)} className="btn-ghost flex items-center gap-2 text-sm mb-3">
        <Filter size={14} /> {showFilters ? 'Hide Filters' : 'Show Filters'}
      </button>

      {showFilters && (
        <div className="card mb-4 grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-gray-500">Type</label>
            <select className="input" value={filters.type} onChange={e => setF('type', e.target.value)}>
              <option value="">All</option>
              <option>expense</option><option>income</option><option>transfer</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Category</label>
            <select className="input" value={filters.categoryId} onChange={e => setF('categoryId', e.target.value)}>
              <option value="">All</option>
              {state.categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Payment Mode</label>
            <select className="input" value={filters.paymentMode} onChange={e => setF('paymentMode', e.target.value)}>
              <option value="">All</option>
              {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">From Date</label>
            <input className="input" type="date" value={filters.dateFrom} onChange={e => setF('dateFrom', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-gray-500">To Date</label>
            <input className="input" type="date" value={filters.dateTo} onChange={e => setF('dateTo', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-gray-500">Min Amount</label>
            <input className="input" type="number" placeholder="0" value={filters.amountMin} onChange={e => setF('amountMin', e.target.value)} />
          </div>
          <button onClick={() => setFilters({ type:'',categoryId:'',paymentMode:'',dateFrom:'',dateTo:'',amountMin:'',amountMax:'' })}
            className="btn-ghost text-xs col-span-2 md:col-span-1">Clear Filters</button>
        </div>
      )}

      <p className="text-xs text-gray-400 mb-2">{filtered.length} transactions</p>

      <div className="flex flex-col gap-2">
        {filtered.length === 0 ? (
          <div className="card text-center text-gray-400 py-10">No transactions found</div>
        ) : filtered.map(tx => {
          const cat = state.categories.find(c => c.id === tx.categoryId)
          const acc = state.accounts.find(a => a.id === tx.accountId)
          return (
            <div key={tx.id} className="card flex items-center gap-3 py-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ background: (cat?.color || '#888') + '22' }}>
                {cat?.icon || '💸'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm truncate">{cat?.name || tx.type}</p>
                  {(tx.tags || []).map(t => <span key={t} className="badge bg-gray-100 dark:bg-gray-800 text-gray-500">{t}</span>)}
                </div>
                <p className="text-xs text-gray-400">{acc?.name} · {tx.paymentMode} · {tx.date}</p>
                {tx.note && <p className="text-xs text-gray-400 truncate">{tx.note}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-bold text-sm ${tx.type === 'income' ? 'text-green-500' : tx.type === 'expense' ? 'text-red-500' : 'text-blue-500'}`}>
                  {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '↔'}{formatCurrency(tx.amount, state.currency)}
                </span>
                <button onClick={() => deleteTransaction(tx.id)} className="text-gray-300 hover:text-red-500 p-1">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {showAdd && <AddTransactionModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}
