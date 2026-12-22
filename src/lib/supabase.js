import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const isConfigured =
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabaseAnonKey.includes('your-supabase-anon-key')

// Always create a client (won't throw on creation, only on actual requests).
// If env is not configured, requests will fail gracefully with a clear error.
let supabase
try {
  supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')
} catch (err) {
  console.warn('Failed to create Supabase client:', err)
  supabase = null
}

export { supabase }
export const isSupabaseConfigured = isConfigured

if (!isConfigured) {
  console.warn(
    'Supabase not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (copy from .env.example).'
  )
}
