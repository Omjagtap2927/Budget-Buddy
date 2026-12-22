import { supabase } from './supabase'

const handleError = (err, context) => {
  console.error(`[Supabase] ${context}:`, err)
  throw err
}

const toRecord = (row) => {
  const { user_id, ...rest } = row
  return rest
}

export const getProfile = async (userId) => {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
  if (error) handleError(error, 'getProfile')
  return data
}

export const upsertProfile = async (profile) => {
  const { error } = await supabase.from('profiles').upsert(profile)
  if (error) handleError(error, 'upsertProfile')
}

export const markSeeded = async (userId) => {
  await upsertProfile({ id: userId, seeded: true })
}

export const fetchAccounts = async (userId) => {
  const { data, error } = await supabase.from('accounts').select('*').eq('user_id', userId).order('created_at', { ascending: true })
  if (error) handleError(error, 'fetchAccounts')
  return (data || []).map(toRecord)
}

export const addAccount = async (userId, account) => {
  const { data, error } = await supabase.from('accounts').insert({ ...account, user_id: userId }).select().single()
  if (error) handleError(error, 'addAccount')
  return toRecord(data)
}

export const deleteAccount = async (userId, id) => {
  const { error } = await supabase.from('accounts').delete().eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'deleteAccount')
}

export const fetchCategories = async (userId) => {
  const { data, error } = await supabase.from('categories').select('*').eq('user_id', userId).order('created_at', { ascending: true })
  if (error) handleError(error, 'fetchCategories')
  return (data || []).map(toRecord)
}

export const addCategory = async (userId, category) => {
  const { data, error } = await supabase.from('categories').insert({ ...category, user_id: userId }).select().single()
  if (error) handleError(error, 'addCategory')
  return toRecord(data)
}

export const deleteCategory = async (userId, id) => {
  const { error } = await supabase.from('categories').delete().eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'deleteCategory')
}

export const fetchTransactions = async (userId) => {
  const { data, error } = await supabase.from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false })
  if (error) handleError(error, 'fetchTransactions')
  return (data || []).map((row) => ({ ...toRecord(row), tags: row.tags || [] }))
}

export const addTransaction = async (userId, tx) => {
  const { data, error } = await supabase.from('transactions').insert({ ...tx, user_id: userId }).select().single()
  if (error) handleError(error, 'addTransaction')
  return { ...toRecord(data), tags: data.tags || [] }
}

export const deleteTransaction = async (userId, id) => {
  const { error } = await supabase.from('transactions').delete().eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'deleteTransaction')
}

export const fetchBudgets = async (userId) => {
  const { data, error } = await supabase.from('budgets').select('*').eq('user_id', userId).order('month', { ascending: true })
  if (error) handleError(error, 'fetchBudgets')
  return (data || []).map(toRecord)
}

export const setBudget = async (userId, budget) => {
  const { data, error } = await supabase.from('budgets').upsert({ ...budget, user_id: userId }, { onConflict: 'user_id,category_id,month' }).select().single()
  if (error) handleError(error, 'setBudget')
  return toRecord(data)
}

export const deleteBudget = async (userId, id) => {
  const { error } = await supabase.from('budgets').delete().eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'deleteBudget')
}

export const fetchGoals = async (userId) => {
  const { data, error } = await supabase.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: true })
  if (error) handleError(error, 'fetchGoals')
  return (data || []).map(toRecord)
}

export const addGoal = async (userId, goal) => {
  const { data, error } = await supabase.from('goals').insert({ ...goal, user_id: userId, saved: 0 }).select().single()
  if (error) handleError(error, 'addGoal')
  return toRecord(data)
}

export const updateGoal = async (userId, id, updates) => {

export const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', icon: '🍔', color: '#f97316', type: 'expense' },
  { name: 'Rent', icon: '🏠', color: '#8b5cf6', type: 'expense' },
  { name: 'Travel', icon: '✈️', color: '#06b6d4', type: 'expense' },
  { name: 'Bills', icon: '⚡', color: '#eab308', type: 'expense' },
  { name: 'Health', icon: '💊', color: '#ef4444', type: 'expense' },
  { name: 'Shopping', icon: '🛍️', color: '#ec4899', type: 'expense' },
  { name: 'Salary', icon: '💼', color: '#22c55e', type: 'income' },
  { name: 'Freelance', icon: '💻', color: '#3b82f6', type: 'income' },
  { name: 'Investment', icon: '📈', color: '#10b981', type: 'income' },
]

export const DEFAULT_ACCOUNTS = [
  { name: 'Cash', icon: '💵', color: '#22c55e', balance: 0 },
  { name: 'Bank Account', icon: '🏦', color: '#3b82f6', balance: 0 },
  { name: 'Credit Card', icon: '💳', color: '#8b5cf6', balance: 0 },
  { name: 'UPI / Wallet', icon: '📱', color: '#f97316', balance: 0 },
]

export const seedDefaultData = async (userId) => {
  for (const cat of DEFAULT_CATEGORIES) {
    await addCategory(userId, cat)
  }
  for (const acc of DEFAULT_ACCOUNTS) {
    await addAccount(userId, acc)
  }
  await markSeeded(userId)
}
  const { error } = await supabase.from('goals').update(updates).eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'updateGoal')
}

export const deleteGoal = async (userId, id) => {
  const { error } = await supabase.from('goals').delete().eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'deleteGoal')
}

export const fetchRecurring = async (userId) => {
  const { data, error } = await supabase.from('recurring').select('*').eq('user_id', userId).order('created_at', { ascending: true })
  if (error) handleError(error, 'fetchRecurring')
  return (data || []).map(toRecord)
}

export const addRecurring = async (userId, recurring) => {
  const { data, error } = await supabase.from('recurring').insert({ ...recurring, user_id: userId }).select().single()
  if (error) handleError(error, 'addRecurring')
  return toRecord(data)
}

export const deleteRecurring = async (userId, id) => {
  const { error } = await supabase.from('recurring').delete().eq('id', id).eq('user_id', userId)
  if (error) handleError(error, 'deleteRecurring')
}