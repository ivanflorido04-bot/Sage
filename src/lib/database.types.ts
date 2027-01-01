// Forma de las tablas de Supabase, para que el editor avise si te equivocas en un campo.
// Si cambian las tablas (supabase/migrations), hay que actualizar este archivo.
import type { Mascot } from './mascot'
import type { Recipe } from './nutrition'

export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.2' }
  public: {
    Tables: {
      foods: {
        Row: {
          id: string
          user_id: string
          name: string
          kind: string
          unit: string
          serving_grams: number
          calories: number
          protein: number
          carbs: number
          fat: number
          recipe: Recipe | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          name: string; kind: string; unit: string; serving_grams: number
          calories: number; protein: number; carbs: number; fat: number; recipe?: Recipe | null
        }
        Update: {
          name?: string; kind?: string; unit?: string; serving_grams?: number
          calories?: number; protein?: number; carbs?: number; fat?: number; recipe?: Recipe | null
        }
        Relationships: []
      }
      meals: {
        Row: {
          id: string
          user_id: string
          eaten_on: string
          meal_type: string
          name: string
          calories: number
          grams: number | null
          unit: string
          protein: number | null
          carbs: number | null
          fat: number | null
          created_at: string
        }
        ComputedFields: never
        // Lo que falta (id, user_id, created_at) lo rellena la base de datos.
        Insert: {
          eaten_on: string; meal_type: string; name: string; calories: number
          grams?: number | null; unit?: string; protein?: number | null; carbs?: number | null; fat?: number | null
        }
        Update: {
          eaten_on?: string; meal_type?: string; name?: string; calories?: number
          grams?: number | null; unit?: string; protein?: number | null; carbs?: number | null; fat?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          name: string
          daily_calorie_goal: number | null
          daily_protein_goal: number | null
          daily_fat_goal: number | null
          quiz_answers: unknown // un objeto con las respuestas; lo comprueba restoreAnswers
          quiz_seen_at: string | null
          checklist: string[] | null
          favorites: { name: string; grams: number }[]
          mascot: Mascot | null
          weight_goal: number | null
          created_at: string
        }
        ComputedFields: never
        Insert: never // el perfil se crea solo al registrarse
        Update: {
          name?: string; daily_calorie_goal?: number | null; daily_protein_goal?: number | null; daily_fat_goal?: number | null
          quiz_answers?: unknown; quiz_seen_at?: string | null; checklist?: string[] | null
          favorites?: { name: string; grams: number }[]
          mascot?: Mascot | null
          weight_goal?: number | null
        }
        Relationships: []
      }
      weights: {
        Row: { user_id: string; measured_on: string; kg: number; created_at: string }
        ComputedFields: never
        Insert: { measured_on: string; kg: number }
        Update: { measured_on?: string; kg?: number }
        Relationships: []
      }
      push_devices: {
        Row: { endpoint: string; user_id: string; p256dh: string; auth_key: string; time_zone: string; seen_at: string; created_at: string }
        ComputedFields: never
        Insert: { endpoint: string; p256dh: string; auth_key: string; time_zone: string; seen_at?: string }
        Update: { time_zone?: string; seen_at?: string }
        Relationships: []
      }
      reminders: {
        Row: { user_id: string; meal_type: 'breakfast' | 'lunch' | 'dinner'; remind_at: string; active: boolean; sent_on: string | null }
        ComputedFields: never
        Insert: { meal_type: 'breakfast' | 'lunch' | 'dinner'; remind_at: string; active?: boolean }
        Update: { remind_at?: string; active?: boolean }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
