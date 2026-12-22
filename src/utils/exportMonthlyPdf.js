import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { format, parseISO } from 'date-fns'
import { formatCurrency, filterByMonth, totalByType, getCategorySpend, CURRENCIES } from './helpers'

/**
 * Generates and downloads a monthly expense PDF report.
 *
 * @param {Object} params
 * @param {string} params.month - 'yyyy-MM'
 * @param {Array} params.transactions
 * @param {Array} params.accounts
 * @param {Array} params.categories
 * @param {Array} params.budgets
 * @param {string} params.userEmail
 * @param {string} params.currency - e.g. 'INR'
 */
export default function exportMonthlyPdf({ month, transactions, accounts, categories, budgets, userEmail, currency }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const { symbol } = CURRENCIES[currency] || CURRENCIES.INR
  const allTime = !month
  const normalizedTransactions = transactions.map(tx => ({
    ...tx,
    categoryId: tx.categoryId ?? tx.category_id,
    accountId: tx.accountId ?? tx.account_id,
    toAccountId: tx.toAccountId ?? tx.to_account_id,
    paymentMode: tx.paymentMode ?? tx.payment_mode,
  }))
  const normalizedBudgets = budgets.map(budget => ({
    ...budget,
    categoryId: budget.categoryId ?? budget.category_id,
  }))
  const monthTxns = allTime ? normalizedTransactions : filterByMonth(normalizedTransactions, month)
  const income = totalByType(monthTxns, 'income')
  const expense = totalByType(monthTxns, 'expense')
  const netWorth = accounts.reduce((s, a) => s + (a.balance || 0), 0)
  const label = allTime ? 'All Time' : format(parseISO(month + '-01'), 'MMMM yyyy')

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 14

  const footer = (data) => {
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.setFont('helvetica', 'normal')
    doc.text(`Page ${data.pageNumber}`, pageWidth / 2, pageHeight - 8, { align: 'center' })
    doc.text(`Expense Report · ${label}`, marginX, pageHeight - 8)
    doc.text(`Generated for ${userEmail || '—'}`, pageWidth - marginX, pageHeight - 8, { align: 'right' })
  }

  const sectionTitle = (title, y) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(20, 20, 20)
    doc.text(title, marginX, y)
    return y + 8
  }

  // ---------------- Header ----------------
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(37, 99, 235)
  doc.text('Expense Report', marginX, 22)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(100, 100, 100)
  doc.text(`Monthly Expense Report · ${label}`, marginX, 32)
  doc.text(`User: ${userEmail || '—'}`, marginX, 39)
  doc.text(`Currency: ${symbol} (${currency})`, marginX, 46)
  doc.line(marginX, 51, pageWidth - marginX, 51)

  // ---------------- Summary ----------------
  let y = sectionTitle('Summary', 61)
  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Amount']],
    body: [
      ['Total Income', formatCurrency(income, currency)],
      ['Total Expense', formatCurrency(expense, currency)],
      ['Net Savings', formatCurrency(income - expense, currency)],
      ['Total Net Worth', formatCurrency(netWorth, currency)],
    ],
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 4, textColor: [20, 20, 20] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontSize: 10 },
    margin: { left: marginX },
    didDrawPage: footer,
  })
  y = (doc.lastAutoTable.finalY || y) + 12

  // ---------------- Category-wise breakdown ----------------
  y = sectionTitle('Category-wise Breakdown', y)
  const expenseCategories = categories.filter(c => c.type === 'expense')
  const catRows = expenseCategories.map(c => {
    const spent = getCategorySpend(monthTxns, c.id, month)
    const budgetEntry = normalizedBudgets.find(b => b.categoryId === c.id && b.month === month)
    const budget = budgetEntry?.limit ?? 0
    const remaining = Math.max(0, budget - spent)
    const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0
    return allTime
      ? [c.name, '-', formatCurrency(spent, currency), '-', '-']
      : [c.name, formatCurrency(budget, currency), formatCurrency(spent, currency), formatCurrency(remaining, currency), `${pct}%`]
  })
  autoTable(doc, {
    startY: y,
    head: [['Category', 'Budget', 'Spent', 'Remaining', '% Used']],
    body: catRows.length ? catRows : [['No expenses this month', '-', '-', '-', '-']],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 4, textColor: [20, 20, 20] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontSize: 9 },
    margin: { left: marginX },
    didDrawPage: footer,
  })
  y = (doc.lastAutoTable.finalY || y) + 14

  // ---------------- Detailed transactions ----------------
  y = sectionTitle(`Transactions (${label})`, y)
  const ordered = [...monthTxns].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const txRows = ordered.map(t => {
    const cat = categories.find(c => c.id === t.categoryId)
    const acc = accounts.find(a => a.id === t.accountId)
    const toAccount = accounts.find(a => a.id === t.toAccountId)
    const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''
    const accountLabel = t.type === 'transfer'
      ? `${acc?.name || '-'} -> ${toAccount?.name || '-'}`
      : acc?.name || '-'
    return [
      format(parseISO(t.date), 'dd MMM yyyy'),
      t.type.charAt(0).toUpperCase() + t.type.slice(1),
      cat?.name || '-',
      accountLabel,
      t.paymentMode || '-',
      t.note || '-',
      `${sign}${sign ? ' ' : ''}${formatCurrency(t.amount, currency)}`,
    ]
  })
  autoTable(doc, {
    startY: y,
    head: [['Date', 'Type', 'Category', 'Account / Transfer', 'Payment Mode', 'Note', 'Amount']],
    body: txRows.length ? txRows : [['No transactions', '-', '-', '-', '-', '-', '-']],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3.5, overflow: 'linebreak', textColor: [20, 20, 20] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontSize: 8 },
    margin: { left: marginX, right: marginX },
    didDrawPage: footer,
  })

  doc.save(`expense-report-${allTime ? 'all-time' : month}.pdf`)
}
