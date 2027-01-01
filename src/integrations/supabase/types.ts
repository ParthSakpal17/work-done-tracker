export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      analyses: {
        Row: {
          action_verb_score: number
          ats_score: number
          created_at: string
          education_score: number
          experience_score: number
          formatting_score: number
          grammar_score: number
          id: string
          is_favorite: boolean
          job_description_id: string | null
          job_title: string
          keyword_score: number
          matched_keywords: NonNullable<Json>
          missing_keywords: NonNullable<Json>
          missing_skills: NonNullable<Json>
          model: string
          priority_improvements: NonNullable<Json>
          project_score: number
          provider: string
          readability_score: number
          resume_id: string | null
          resume_name: string
          skills_score: number
          strengths: NonNullable<Json>
          suggestions: NonNullable<Json>
          summary: string
          user_id: string
          weak_sections: NonNullable<Json>
          weaknesses: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action_verb_score?: number
          ats_score?: number
          created_at?: string
          education_score?: number
          experience_score?: number
          formatting_score?: number
          grammar_score?: number
          id?: string
          is_favorite?: boolean
          job_description_id?: string | null
          job_title?: string
          keyword_score?: number
          matched_keywords?: NonNullable<Json>
          missing_keywords?: NonNullable<Json>
          missing_skills?: NonNullable<Json>
          model?: string
          priority_improvements?: NonNullable<Json>
          project_score?: number
          provider?: string
          readability_score?: number
          resume_id?: string | null
          resume_name?: string
          skills_score?: number
          strengths?: NonNullable<Json>
          suggestions?: NonNullable<Json>
          summary?: string
          user_id: string
          weak_sections?: NonNullable<Json>
          weaknesses?: NonNullable<Json>
        }
        Update: {
          action_verb_score?: number
          ats_score?: number
          created_at?: string
          education_score?: number
          experience_score?: number
          formatting_score?: number
          grammar_score?: number
          id?: string
          is_favorite?: boolean
          job_description_id?: string | null
          job_title?: string
          keyword_score?: number
          matched_keywords?: NonNullable<Json>
          missing_keywords?: NonNullable<Json>
          missing_skills?: NonNullable<Json>
          model?: string
          priority_improvements?: NonNullable<Json>
          project_score?: number
          provider?: string
          readability_score?: number
          resume_id?: string | null
          resume_name?: string
          skills_score?: number
          strengths?: NonNullable<Json>
          suggestions?: NonNullable<Json>
          summary?: string
          user_id?: string
          weak_sections?: NonNullable<Json>
          weaknesses?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "analyses_job_description_id_fkey"
            columns: ["job_description_id"]
            isOneToOne: false
            referencedRelation: "job_descriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          last_used_at: string | null
          name: string
          prefix: string
          revoked_at: string | null
          scopes: NonNullable<Json>
          token_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          last_used_at?: string | null
          name?: string
          prefix?: string
          revoked_at?: string | null
          scopes?: NonNullable<Json>
          token_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          last_used_at?: string | null
          name?: string
          prefix?: string
          revoked_at?: string | null
          scopes?: NonNullable<Json>
          token_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          category: string
          created_at: string
          description: string
          id: string
          ip_address: string
          metadata: NonNullable<Json>
          user_agent: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          ip_address?: string
          metadata?: NonNullable<Json>
          user_agent?: string
          user_id: string
        }
        Update: {
          action?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          ip_address?: string
          metadata?: NonNullable<Json>
          user_agent?: string
          user_id?: string
        }
        Relationships: []
      }
      connected_accounts: {
        Row: {
          account_email: string
          account_label: string
          connected_at: string
          created_at: string
          id: string
          provider: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_email?: string
          account_label?: string
          connected_at?: string
          created_at?: string
          id?: string
          provider: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_email?: string
          account_label?: string
          connected_at?: string
          created_at?: string
          id?: string
          provider?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          amount: number
          created_at: string
          expires_at: string | null
          id: string
          kind: string
          reason: string
          reference_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          expires_at?: string | null
          id?: string
          kind?: string
          reason?: string
          reference_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          kind?: string
          reason?: string
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string
          hosted_url: string | null
          id: string
          issued_at: string
          number: string
          paid_at: string | null
          pdf_url: string | null
          period_end: string | null
          period_start: string | null
          plan: string
          provider: string
          provider_invoice_id: string | null
          status: string
          tax: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string
          hosted_url?: string | null
          id?: string
          issued_at?: string
          number?: string
          paid_at?: string | null
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          plan?: string
          provider?: string
          provider_invoice_id?: string | null
          status?: string
          tax?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string
          hosted_url?: string | null
          id?: string
          issued_at?: string
          number?: string
          paid_at?: string | null
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          plan?: string
          provider?: string
          provider_invoice_id?: string | null
          status?: string
          tax?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      job_description_versions: {
        Row: {
          change_note: string
          created_at: string
          id: string
          job_description_id: string
          snapshot: NonNullable<Json>
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          change_note?: string
          created_at?: string
          id?: string
          job_description_id: string
          snapshot?: NonNullable<Json>
          user_id: string
          version: number
        }
        Update: {
          change_note?: string
          created_at?: string
          id?: string
          job_description_id?: string
          snapshot?: NonNullable<Json>
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "job_description_versions_job_description_id_fkey"
            columns: ["job_description_id"]
            isOneToOne: false
            referencedRelation: "job_descriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      job_descriptions: {
        Row: {
          ai_summary: string
          company: string | null
          created_at: string
          description: string
          education: string | null
          employment_type: string
          experience_level: string
          external_id: string | null
          id: string
          is_archived: boolean
          is_favorite: boolean
          keywords: NonNullable<Json>
          location: string | null
          min_experience_years: number | null
          preferred_skills: NonNullable<Json>
          required_skills: NonNullable<Json>
          responsibilities: NonNullable<Json>
          salary_currency: string
          salary_max: number | null
          salary_min: number | null
          salary_period: string
          source: string
          source_url: string | null
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string
          company?: string | null
          created_at?: string
          description: string
          education?: string | null
          employment_type?: string
          experience_level?: string
          external_id?: string | null
          id?: string
          is_archived?: boolean
          is_favorite?: boolean
          keywords?: NonNullable<Json>
          location?: string | null
          min_experience_years?: number | null
          preferred_skills?: NonNullable<Json>
          required_skills?: NonNullable<Json>
          responsibilities?: NonNullable<Json>
          salary_currency?: string
          salary_max?: number | null
          salary_min?: number | null
          salary_period?: string
          source?: string
          source_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          ai_summary?: string
          company?: string | null
          created_at?: string
          description?: string
          education?: string | null
          employment_type?: string
          experience_level?: string
          external_id?: string | null
          id?: string
          is_archived?: boolean
          is_favorite?: boolean
          keywords?: NonNullable<Json>
          location?: string | null
          min_experience_years?: number | null
          preferred_skills?: NonNullable<Json>
          required_skills?: NonNullable<Json>
          responsibilities?: NonNullable<Json>
          salary_currency?: string
          salary_max?: number | null
          salary_min?: number | null
          salary_period?: string
          source?: string
          source_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      optimization_revisions: {
        Row: {
          action: string
          changes: NonNullable<Json>
          content: string
          created_at: string
          id: string
          keywords_added: NonNullable<Json>
          label: string
          metrics: NonNullable<Json>
          model: string
          notes: string
          parent_revision_id: string | null
          provider: string
          session_id: string
          user_id: string
          variant_label: string
          version: number
          weak_words_removed: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action?: string
          changes?: NonNullable<Json>
          content?: string
          created_at?: string
          id?: string
          keywords_added?: NonNullable<Json>
          label?: string
          metrics?: NonNullable<Json>
          model?: string
          notes?: string
          parent_revision_id?: string | null
          provider?: string
          session_id: string
          user_id: string
          variant_label?: string
          version: number
          weak_words_removed?: NonNullable<Json>
        }
        Update: {
          action?: string
          changes?: NonNullable<Json>
          content?: string
          created_at?: string
          id?: string
          keywords_added?: NonNullable<Json>
          label?: string
          metrics?: NonNullable<Json>
          model?: string
          notes?: string
          parent_revision_id?: string | null
          provider?: string
          session_id?: string
          user_id?: string
          variant_label?: string
          version?: number
          weak_words_removed?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "optimization_revisions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "optimization_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      optimization_sessions: {
        Row: {
          base_content: string
          created_at: string
          current_revision_id: string | null
          id: string
          job_description_id: string | null
          job_title: string
          resume_id: string | null
          resume_name: string
          revision_count: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          base_content?: string
          created_at?: string
          current_revision_id?: string | null
          id?: string
          job_description_id?: string | null
          job_title?: string
          resume_id?: string | null
          resume_name?: string
          revision_count?: number
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          base_content?: string
          created_at?: string
          current_revision_id?: string | null
          id?: string
          job_description_id?: string | null
          job_title?: string
          resume_id?: string | null
          resume_name?: string
          revision_count?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "optimization_sessions_job_description_id_fkey"
            columns: ["job_description_id"]
            isOneToOne: false
            referencedRelation: "job_descriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "optimization_sessions_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string
          failure_reason: string | null
          id: string
          invoice_id: string | null
          method: string
          processed_at: string
          provider: string
          provider_payment_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string
          failure_reason?: string | null
          id?: string
          invoice_id?: string | null
          method?: string
          processed_at?: string
          provider?: string
          provider_payment_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string
          failure_reason?: string | null
          id?: string
          invoice_id?: string | null
          method?: string
          processed_at?: string
          provider?: string
          provider_payment_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      resume_parsed_data: {
        Row: {
          char_count: number
          content: string
          created_at: string
          id: string
          parser: string
          resume_id: string
          updated_at: string
          user_id: string
          word_count: number
        }
        ComputedFields: never
        Insert: {
          char_count?: number
          content?: string
          created_at?: string
          id?: string
          parser?: string
          resume_id: string
          updated_at?: string
          user_id: string
          word_count?: number
        }
        Update: {
          char_count?: number
          content?: string
          created_at?: string
          id?: string
          parser?: string
          resume_id?: string
          updated_at?: string
          user_id?: string
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "resume_parsed_data_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: true
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      resumes: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          file_type: string
          id: string
          is_favorite: boolean
          storage_path: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number
          file_type: string
          id?: string
          is_favorite?: boolean
          storage_path: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          is_favorite?: boolean
          storage_path?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_events: {
        Row: {
          created_at: string
          effective_at: string
          from_plan: string
          id: string
          note: string
          provider: string
          to_plan: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_at?: string
          from_plan?: string
          id?: string
          note?: string
          provider?: string
          to_plan?: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          effective_at?: string
          from_plan?: string
          id?: string
          note?: string
          provider?: string
          to_plan?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount: number
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          interval: string
          pending_plan: string | null
          plan: string
          provider: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_end: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          interval?: string
          pending_plan?: string | null
          plan?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          interval?: string
          pending_plan?: string | null
          plan?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      usage_counters: {
        Row: {
          analyses_used: number
          created_at: string
          id: string
          period_start: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analyses_used?: number
          created_at?: string
          id?: string
          period_start: string
          updated_at?: string
          user_id: string
        }
        Update: {
          analyses_used?: number
          created_at?: string
          id?: string
          period_start?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string
          high_contrast: boolean
          language: string
          larger_text: boolean
          notify_analysis_complete: boolean
          notify_billing_alerts: boolean
          notify_product_emails: boolean
          notify_security_alerts: boolean
          notify_weekly_summary: boolean
          privacy_ai_training: boolean
          privacy_profile_discoverable: boolean
          privacy_retention_days: number
          privacy_usage_analytics: boolean
          reduce_motion: boolean
          theme: string
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          high_contrast?: boolean
          language?: string
          larger_text?: boolean
          notify_analysis_complete?: boolean
          notify_billing_alerts?: boolean
          notify_product_emails?: boolean
          notify_security_alerts?: boolean
          notify_weekly_summary?: boolean
          privacy_ai_training?: boolean
          privacy_profile_discoverable?: boolean
          privacy_retention_days?: number
          privacy_usage_analytics?: boolean
          reduce_motion?: boolean
          theme?: string
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          high_contrast?: boolean
          language?: string
          larger_text?: boolean
          notify_analysis_complete?: boolean
          notify_billing_alerts?: boolean
          notify_product_emails?: boolean
          notify_security_alerts?: boolean
          notify_weekly_summary?: boolean
          privacy_ai_training?: boolean
          privacy_profile_discoverable?: boolean
          privacy_retention_days?: number
          privacy_usage_analytics?: boolean
          reduce_motion?: boolean
          theme?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_sessions: {
        Row: {
          browser: string
          created_at: string
          device: string
          id: string
          ip_address: string
          is_current: boolean
          last_seen_at: string
          location: string
          platform: string
          revoked_at: string | null
          session_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string
          created_at?: string
          device?: string
          id?: string
          ip_address?: string
          is_current?: boolean
          last_seen_at?: string
          location?: string
          platform?: string
          revoked_at?: string | null
          session_token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          browser?: string
          created_at?: string
          device?: string
          id?: string
          ip_address?: string
          is_current?: boolean
          last_seen_at?: string
          location?: string
          platform?: string
          revoked_at?: string | null
          session_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_analysis_usage: {
        Args: { _period_start: string; _user_id: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
