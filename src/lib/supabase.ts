import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

// Vite solo expone al navegador las variables que empiezan por VITE_ (ver .env.local).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Faltan las claves de Supabase. Copia .env.example como .env.local y rellénalo.')
}

export const supabase = createClient<Database>(url, key)
