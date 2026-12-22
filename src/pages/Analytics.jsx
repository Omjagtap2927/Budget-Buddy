import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatCurrency, filterByMonth, totalByType } from '../utils/helpers'
import { PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Legend } from 'recharts'
import { format, subMonths } from 'date-fns'
import { Download } from 'lucide-react'
import exportMonthlyPdf from '../utils/exportMonthlyPdf'
import toast from 'react-hot-toast'

export default function Analytics() {
  const { state, user } = useApp()
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))

  const monthTxns = filterByMonth(state.transactions, month)
  const income  = totalByType(monthTxns, 'income')
  const expense = totalByType(monthTxns, 'expense')

  function exportPdf() {
    try {
      exportMonthlyPdf({
        month,
        transactions: state.transactions,
        accounts: state.accounts,
        categories: state.categories,
        budgets: state.budgets,
        userEmail: user?.email || '',
        currency: state.currency,
      })
      toast.success('Analytics PDF downloaded')
    } catch (error) {
      console.error('Failed to export analytics PDF:', error)
      toast.error(`PDF export failed: ${error.message || 'unknown error'}`)
    }
  }

  // Pie data - expense by category
  const pieData = state.categories
    .filter(c => c.type === 'expense')
    .map(c => ({
      name: c.name,
      value: monthTxns.filter(t => t.type === 'expense' && t.categoryId === c.id).reduce((s, t) => s + t.amount, 0),
      color: c.color,
      icon: c.icon,
    }))
    .filter(d => d.value > 0)

  // Bar data - last 6 months
  const barData = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(new Date(), 5 - i)
    const m = format(d, 'yyyy-MM')
    const txns = filterByMonth(state.transactions, m)
    return {
      month: format(d, 'MMM'),
      Income: totalByType(txns, 'income'),
      Expense: totalByType(txns, 'expense'),
    }
  })

  // Payment mode breakdown
  const modeData = {}
  monthTxns.filter(t => t.type === 'expense').forEach(t => {
    modeData[t.paymentMode || 'Other'] = (modeData[t.paymentMode || 'Other'] || 0) + t.amount
  })
  const modeArr = Object.entries(modeData).map(([name, value]) => ({ name, value }))

  return (
    <div className="p-4 pb-24 md:pb-4 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold">Analytics</h1>
          <input className="input w-36" type="month" value={month} onChange={e => setMonth(e.target.value)} />
        </div>
        <button onClick={exportPdf} className="btn-primary flex items-center gap-1 text-sm">
          <Download size={14} /> Export PDF
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="card text-center">
          <p className="text-xs text-gray-500">Income</p>
          <p className="font-bold text-green-500">{formatCurrency(income, state.currency)}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs text-gray-500">Expense</p>
          <p className="font-bold text-red-500">{formatCurrency(expense, state.currency)}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs text-gray-500">Net</p>
          <p className={`font-bold ${income - expense >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatCurrency(income - expense, state.currency)}</p>
        </div>
      </div>

      {/* Pie Chart */}
      <div className="card mb-6">
        <h2 className="font-semibold mb-4">Expense by Category</h2>
        {pieData.length === 0 ? (
          <p className="text-center text-gray-400 py-8">No expense data</p>
        ) : (
          <div className="flex flex-col md:flex-row items-center gap-4">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                  {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v, state.currency)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-2 min-w-[160px]">
              {pieData.map(d => (
                <div key={d.name} className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ background: d.color }} />
                  <span className="flex-1 truncate">{d.icon} {d.name}</span>
                  <span className="font-medium">{formatCurrency(d.value, state.currency)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bar Chart */}
      <div className="card mb-6">
        <h2 className="font-semibold mb-4">6-Month Trend</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={barData} barSize={16}>
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => formatCurrency(v, state.currency)} />
            <Legend />
            <Bar dataKey="Income" fill="#22c55e" radius={[4,4,0,0]} />
            <Bar dataKey="Expense" fill="#ef4444" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Payment Mode */}
      {modeArr.length > 0 && (
        <div className="card">
          <h2 className="font-semibold mb-4">Payment Mode Breakdown</h2>
          <div className="flex flex-col gap-2">
            {modeArr.sort((a,b) => b.value - a.value).map(m => (
              <div key={m.name} className="flex items-center gap-3">
                <span className="text-sm w-28 truncate">{m.name}</span>
                <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.round(m.value / expense * 100)}%` }} />
                </div>
                <span className="text-xs text-gray-500 w-20 text-right">{formatCurrency(m.value, state.currency)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
