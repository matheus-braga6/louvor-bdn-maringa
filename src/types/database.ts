// Tipos do banco no formato gerado pela Supabase CLI.
// Escrito à mão a partir de supabase/migrations. Depois de criar o projeto no Supabase,
// regenere com `npm run db:types` (ver README).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      announcements: {
        Row: {
          id: string
          title: string
          body: string
          link_url: string | null
          author: string | null
          pinned: boolean
          expires_on: string | null
          published_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          body: string
          author?: string | null
          link_url?: string | null
          pinned?: boolean
          expires_on?: string | null
          published_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          body?: string
          author?: string | null
          link_url?: string | null
          pinned?: boolean
          expires_on?: string | null
          published_at?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      studio_settings: {
        Row: {
          id: boolean
          reset_weekday: number
          reset_time: string
          updated_at: string
        }
        Insert: {
          id?: boolean
          reset_weekday?: number
          reset_time?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          reset_weekday?: number
          reset_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      studio_defaults: {
        Row: {
          id: string
          weekday: number
          start_time: string
          end_time: string
          title: string
          front_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          weekday: number
          start_time: string
          end_time: string
          title?: string
          front_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          weekday?: number
          start_time?: string
          end_time?: string
          title?: string
          front_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'studio_defaults_front_id_fkey'
            columns: ['front_id']
            isOneToOne: false
            referencedRelation: 'ministry_fronts'
            referencedColumns: ['id']
          },
        ]
      }
      studio_weeks: {
        Row: {
          week_start: string
          created_at: string
        }
        Insert: {
          week_start: string
          created_at?: string
        }
        Update: {
          week_start?: string
          created_at?: string
        }
        Relationships: []
      }
      studio_bookings: {
        Row: {
          id: string
          week_start: string
          booking_date: string
          start_time: string
          end_time: string
          title: string
          front_id: string | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          week_start: string
          booking_date: string
          start_time: string
          end_time: string
          title?: string
          front_id?: string | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          week_start?: string
          booking_date?: string
          start_time?: string
          end_time?: string
          title?: string
          front_id?: string | null
          notes?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'studio_bookings_week_start_fkey'
            columns: ['week_start']
            isOneToOne: false
            referencedRelation: 'studio_weeks'
            referencedColumns: ['week_start']
          },
          {
            foreignKeyName: 'studio_bookings_front_id_fkey'
            columns: ['front_id']
            isOneToOne: false
            referencedRelation: 'ministry_fronts'
            referencedColumns: ['id']
          },
        ]
      }
      admins: {
        Row: {
          user_id: string
          created_at: string
        }
        Insert: {
          user_id: string
          created_at?: string
        }
        Update: {
          user_id?: string
          created_at?: string
        }
        Relationships: []
      }
      members: {
        Row: {
          id: string
          full_name: string
          nickname: string | null
          email: string | null
          phone: string | null
          birth_date: string | null
          active: boolean
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          full_name: string
          nickname?: string | null
          email?: string | null
          phone?: string | null
          birth_date?: string | null
          active?: boolean
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          nickname?: string | null
          email?: string | null
          phone?: string | null
          birth_date?: string | null
          active?: boolean
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      ministry_fronts: {
        Row: {
          id: string
          name: string
          description: string | null
          color: string
          sort_order: number
          created_at: string
          has_leader: boolean
          has_music_director: boolean
          leader_member_id: string | null
          music_director_member_id: string | null
          rotation_order: number | null
        }
        Insert: {
          id?: string
          name: string
          rotation_order?: number | null
          description?: string | null
          color?: string
          sort_order?: number
          created_at?: string
          has_leader?: boolean
          has_music_director?: boolean
          leader_member_id?: string | null
          music_director_member_id?: string | null
        }
        Update: {
          id?: string
          name?: string
          rotation_order?: number | null
          description?: string | null
          color?: string
          sort_order?: number
          created_at?: string
          has_leader?: boolean
          has_music_director?: boolean
          leader_member_id?: string | null
          music_director_member_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'ministry_fronts_leader_member_id_fkey'
            columns: ['leader_member_id']
            isOneToOne: false
            referencedRelation: 'members'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ministry_fronts_music_director_member_id_fkey'
            columns: ['music_director_member_id']
            isOneToOne: false
            referencedRelation: 'members'
            referencedColumns: ['id']
          },
        ]
      }
      ministry_roles: {
        Row: {
          id: string
          front_id: string
          name: string
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          front_id: string
          name: string
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          front_id?: string
          name?: string
          sort_order?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'ministry_roles_front_id_fkey'
            columns: ['front_id']
            isOneToOne: false
            referencedRelation: 'ministry_fronts'
            referencedColumns: ['id']
          },
        ]
      }
      member_roles: {
        Row: {
          member_id: string
          role_id: string
          created_at: string
        }
        Insert: {
          member_id: string
          role_id: string
          created_at?: string
        }
        Update: {
          member_id?: string
          role_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'member_roles_member_id_fkey'
            columns: ['member_id']
            isOneToOne: false
            referencedRelation: 'members'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'member_roles_role_id_fkey'
            columns: ['role_id']
            isOneToOne: false
            referencedRelation: 'ministry_roles'
            referencedColumns: ['id']
          },
        ]
      }
      schedules: {
        Row: {
          id: string
          event_date: string
          event_time: string | null
          title: string
          notes: string | null
          status: Database['public']['Enums']['schedule_status']
          created_at: string
          updated_at: string
          front_id: string | null
          end_time: string | null
          arrival_time: string | null
          custom_roster: boolean
        }
        Insert: {
          id?: string
          event_date: string
          event_time?: string | null
          title: string
          notes?: string | null
          status?: Database['public']['Enums']['schedule_status']
          created_at?: string
          updated_at?: string
          front_id?: string | null
          end_time?: string | null
          arrival_time?: string | null
          custom_roster?: boolean
        }
        Update: {
          id?: string
          event_date?: string
          event_time?: string | null
          title?: string
          notes?: string | null
          status?: Database['public']['Enums']['schedule_status']
          created_at?: string
          updated_at?: string
          front_id?: string | null
          end_time?: string | null
          arrival_time?: string | null
          custom_roster?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'schedules_front_id_fkey'
            columns: ['front_id']
            isOneToOne: false
            referencedRelation: 'ministry_fronts'
            referencedColumns: ['id']
          },
        ]
      }
      schedule_assignments: {
        Row: {
          id: string
          schedule_id: string
          role_id: string
          member_id: string
          created_at: string
        }
        Insert: {
          id?: string
          schedule_id: string
          role_id: string
          member_id: string
          created_at?: string
        }
        Update: {
          id?: string
          schedule_id?: string
          role_id?: string
          member_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'schedule_assignments_schedule_id_fkey'
            columns: ['schedule_id']
            isOneToOne: false
            referencedRelation: 'schedules'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'schedule_assignments_role_id_fkey'
            columns: ['role_id']
            isOneToOne: false
            referencedRelation: 'ministry_roles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'schedule_assignments_member_id_fkey'
            columns: ['member_id']
            isOneToOne: false
            referencedRelation: 'members'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: never
        Returns: boolean
      }
    }
    Enums: {
      schedule_status: 'draft' | 'published'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
