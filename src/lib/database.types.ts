// Forma de las tablas de Supabase, para que el editor avise si te equivocas en un campo.
// Si cambian las tablas (supabase/migrations), hay que actualizar este archivo.
export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.2' }
  public: {
    Tables: {
      meals: {
        Row: {
          id: string
          user_id: string
          eaten_on: string
          meal_type: string
          name: string
          calories: number
          created_at: string
        }
        ComputedFields: never
        // Lo que falta (id, user_id, created_at) lo rellena la base de datos.
        Insert: { eaten_on: string; meal_type: string; name: string; calories: number }
        Update: { eaten_on?: string; meal_type?: string; name?: string; calories?: number }
        Relationships: []
      }
      profiles: {
        Row: { id: string; name: string; daily_calorie_goal: number | null; created_at: string }
        ComputedFields: never
        Insert: never // el perfil se crea solo al registrarse
        Update: { name?: string; daily_calorie_goal?: number | null }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
