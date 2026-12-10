import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns'

export const CURRENCIES = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'de-DE' },
  GBP: { symbol: '£', locale: 'en-GB' },
}

export function formatCurrency(amount, currency = 'INR') {
  const { locale, symbol } = CURRENCIES[currency] || CURRENCIES.INR
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}

export function formatDate(dateStr) {
  return format(parseISO(dateStr), 'dd MMM yyyy')
}

export function currentMonth() {
  return format(new Date(), 'yyyy-MM')
}

export function monthRange(month) {
  const d = new Date(month + '-01')
  return { start: startOfMonth(d), end: endOfMonth(d) }
}

export function filterByMonth(transactions, month) {
  const { start, end } = monthRange(month)
  return transactions.filter(t => {
    try { return isWithinInterval(parseISO(t.date), { start, end }) } catch { return false }
  })
}

export function getCategorySpend(transactions, categoryId, month) {
  return filterByMonth(transactions, month)
    .filter(t => t.type === 'expense' && t.categoryId === categoryId)
    .reduce((s, t) => s + t.amount, 0)
}

export function totalByType(transactions, type) {
  return transactions.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0)
}

export const PAYMENT_MODES = ['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Net Banking', 'Cheque', 'Other']
