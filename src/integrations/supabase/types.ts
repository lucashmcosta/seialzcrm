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
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      _backup_ct_inbox_cleanup_2026_07: {
        Row: {
          id: string | null
          planned_reason: string | null
          prev_resolved_at: string | null
          prev_status: string | null
          prev_updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          planned_reason?: string | null
          prev_resolved_at?: string | null
          prev_status?: string | null
          prev_updated_at?: string | null
        }
        Update: {
          id?: string | null
          planned_reason?: string | null
          prev_resolved_at?: string | null
          prev_status?: string | null
          prev_updated_at?: string | null
        }
        Relationships: []
      }
      _document_submissions_backup_phase1: {
        Row: {
          attachment_id: string | null
          contact_id: string | null
          created_at: string | null
          deleted_at: string | null
          document_type_id: string | null
          id: string | null
          organization_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by_user_id: string | null
          status: string | null
          updated_at: string | null
          uploaded_at: string | null
          uploaded_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          document_type_id?: string | null
          id?: string | null
          organization_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          uploaded_at?: string | null
          uploaded_by_user_id?: string | null
        }
        Update: {
          attachment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          document_type_id?: string | null
          id?: string | null
          organization_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          uploaded_at?: string | null
          uploaded_by_user_id?: string | null
        }
        Relationships: []
      }
      _documents_e1_backup: {
        Row: {
          document_type_id: string | null
          entity_type: string | null
          id: string | null
        }
        ComputedFields: never
        Insert: {
          document_type_id?: string | null
          entity_type?: string | null
          id?: string | null
        }
        Update: {
          document_type_id?: string | null
          entity_type?: string | null
          id?: string | null
        }
        Relationships: []
      }
      _rbac_v2_policy_backup: {
        Row: {
          policyname: string
          qual: string | null
          tablename: string
          with_check: string | null
        }
        ComputedFields: never
        Insert: {
          policyname: string
          qual?: string | null
          tablename: string
          with_check?: string | null
        }
        Update: {
          policyname?: string
          qual?: string | null
          tablename?: string
          with_check?: string | null
        }
        Relationships: []
      }
      activities: {
        Row: {
          activity_type: Database["public"]["Enums"]["activity_type"]
          body: string | null
          contact_id: string | null
          created_at: string | null
          created_by_user_id: string | null
          deleted_at: string | null
          id: string
          is_sample: boolean | null
          media_source_url: string | null
          media_status: string | null
          media_storage_url: string | null
          occurred_at: string | null
          opportunity_id: string | null
          organization_id: string
          source_external_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          activity_type: Database["public"]["Enums"]["activity_type"]
          body?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          deleted_at?: string | null
          id?: string
          is_sample?: boolean | null
          media_source_url?: string | null
          media_status?: string | null
          media_storage_url?: string | null
          occurred_at?: string | null
          opportunity_id?: string | null
          organization_id: string
          source_external_id?: string | null
          title: string
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["activity_type"]
          body?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          deleted_at?: string | null
          id?: string
          is_sample?: boolean | null
          media_source_url?: string | null
          media_status?: string | null
          media_storage_url?: string | null
          occurred_at?: string | null
          opportunity_id?: string | null
          organization_id?: string
          source_external_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "activities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action: string
          admin_user_id: string | null
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_user_id?: string | null
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          admin_user_id?: string | null
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_integrations: {
        Row: {
          category: string
          config_schema: Json | null
          created_at: string | null
          description: string | null
          documentation_url: string | null
          id: string
          logo_url: string | null
          master_config: Json | null
          name: string
          slug: string
          sort_order: number | null
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          config_schema?: Json | null
          created_at?: string | null
          description?: string | null
          documentation_url?: string | null
          id?: string
          logo_url?: string | null
          master_config?: Json | null
          name: string
          slug: string
          sort_order?: number | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          config_schema?: Json | null
          created_at?: string | null
          description?: string | null
          documentation_url?: string | null
          id?: string
          logo_url?: string | null
          master_config?: Json | null
          name?: string
          slug?: string
          sort_order?: number | null
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          admin_user_id: string | null
          body: string | null
          created_at: string | null
          id: string
          read_at: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          body?: string | null
          created_at?: string | null
          id?: string
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          admin_user_id?: string | null
          body?: string | null
          created_at?: string | null
          id?: string
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notifications_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_one_off_job_items: {
        Row: {
          attempts: number
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          id: string
          item_type: string
          job_id: string
          last_error: string | null
          payload: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          item_type: string
          job_id: string
          last_error?: string | null
          payload?: NonNullable<Json>
          status?: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          item_type?: string
          job_id?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_one_off_job_items_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "admin_one_off_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_one_off_jobs: {
        Row: {
          confirm_token_used: string | null
          consecutive_failures: number
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          input_summary: NonNullable<Json>
          job_key: string
          mode: string
          output_summary: NonNullable<Json>
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          confirm_token_used?: string | null
          consecutive_failures?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          input_summary?: NonNullable<Json>
          job_key: string
          mode: string
          output_summary?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Update: {
          confirm_token_used?: string | null
          consecutive_failures?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          input_summary?: NonNullable<Json>
          job_key?: string
          mode?: string
          output_summary?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          admin_user_id: string
          created_at: string | null
          expires_at: string
          id: string
          ip_address: string | null
          mfa_verified: boolean | null
          revoked_at: string | null
          session_token: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          admin_user_id: string
          created_at?: string | null
          expires_at: string
          id?: string
          ip_address?: string | null
          mfa_verified?: boolean | null
          revoked_at?: string | null
          session_token: string
          user_agent?: string | null
        }
        Update: {
          admin_user_id?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          ip_address?: string | null
          mfa_verified?: boolean | null
          revoked_at?: string | null
          session_token?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_sessions_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_users: {
        Row: {
          auth_user_id: string
          created_at: string | null
          email: string
          failed_login_attempts: number | null
          full_name: string
          id: string
          is_active: boolean | null
          last_login_at: string | null
          last_login_ip: string | null
          locked_until: string | null
          mfa_backup_codes: string[] | null
          mfa_enabled: boolean
          mfa_secret: string | null
          mfa_setup_completed_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          created_at?: string | null
          email: string
          failed_login_attempts?: number | null
          full_name: string
          id?: string
          is_active?: boolean | null
          last_login_at?: string | null
          last_login_ip?: string | null
          locked_until?: string | null
          mfa_backup_codes?: string[] | null
          mfa_enabled?: boolean
          mfa_secret?: string | null
          mfa_setup_completed_at?: string | null
          updated_at?: string | null
        }
        Update: {
          auth_user_id?: string
          created_at?: string | null
          email?: string
          failed_login_attempts?: number | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          last_login_at?: string | null
          last_login_ip?: string | null
          locked_until?: string | null
          mfa_backup_codes?: string[] | null
          mfa_enabled?: boolean
          mfa_secret?: string | null
          mfa_setup_completed_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      agent_backtest_runs: {
        Row: {
          agent_id: string
          budget_usd: number
          cases: NonNullable<Json>
          cost_usd: number | null
          counts: Json | null
          created_at: string
          created_by: string | null
          error: string | null
          estimated_cost_usd: number | null
          finished_at: string | null
          id: string
          organization_id: string
          params: NonNullable<Json>
          scenario: string
          status: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          budget_usd: number
          cases?: NonNullable<Json>
          cost_usd?: number | null
          counts?: Json | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          estimated_cost_usd?: number | null
          finished_at?: string | null
          id?: string
          organization_id: string
          params?: NonNullable<Json>
          scenario: string
          status?: string
        }
        Update: {
          agent_id?: string
          budget_usd?: number
          cases?: NonNullable<Json>
          cost_usd?: number | null
          counts?: Json | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          estimated_cost_usd?: number | null
          finished_at?: string | null
          id?: string
          organization_id?: string
          params?: NonNullable<Json>
          scenario?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_backtest_runs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_backtest_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_backtest_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_pending_questions: {
        Row: {
          agent_id: string
          answer: string | null
          answered_at: string | null
          created_at: string | null
          id: string
          organization_id: string
          question: string
          slot: string | null
          source_feedback: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          answer?: string | null
          answered_at?: string | null
          created_at?: string | null
          id?: string
          organization_id: string
          question: string
          slot?: string | null
          source_feedback?: string | null
          status?: string | null
        }
        Update: {
          agent_id?: string
          answer?: string | null
          answered_at?: string | null
          created_at?: string | null
          id?: string
          organization_id?: string
          question?: string
          slot?: string | null
          source_feedback?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_pending_questions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_pending_questions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_logs: {
        Row: {
          agent_id: string
          contact_id: string | null
          context_used: Json | null
          created_at: string | null
          error_message: string | null
          id: string
          input_message: string
          model_used: string | null
          organization_id: string
          output_message: string
          response_time_ms: number | null
          status: string | null
          thread_id: string | null
          tokens_used: number | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          contact_id?: string | null
          context_used?: Json | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          input_message: string
          model_used?: string | null
          organization_id: string
          output_message: string
          response_time_ms?: number | null
          status?: string | null
          thread_id?: string | null
          tokens_used?: number | null
        }
        Update: {
          agent_id?: string
          contact_id?: string | null
          context_used?: Json | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          input_message?: string
          model_used?: string | null
          organization_id?: string
          output_message?: string
          response_time_ms?: number | null
          status?: string | null
          thread_id?: string | null
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agent_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agent_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agent_logs_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_versions: {
        Row: {
          agent_id: string
          ai_model: string | null
          ai_provider: string | null
          change_note: string | null
          compliance_rules: Json | null
          created_at: string | null
          created_by: string | null
          enabled_tools: Json | null
          feedback_rules: Json | null
          id: string
          is_rollback: boolean | null
          kernel_prompt: string | null
          rollback_from_version: number | null
          tool_triggers: Json | null
          version_number: number
          wizard_data: Json | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          ai_model?: string | null
          ai_provider?: string | null
          change_note?: string | null
          compliance_rules?: Json | null
          created_at?: string | null
          created_by?: string | null
          enabled_tools?: Json | null
          feedback_rules?: Json | null
          id?: string
          is_rollback?: boolean | null
          kernel_prompt?: string | null
          rollback_from_version?: number | null
          tool_triggers?: Json | null
          version_number: number
          wizard_data?: Json | null
        }
        Update: {
          agent_id?: string
          ai_model?: string | null
          ai_provider?: string | null
          change_note?: string | null
          compliance_rules?: Json | null
          created_at?: string | null
          created_by?: string | null
          enabled_tools?: Json | null
          feedback_rules?: Json | null
          id?: string
          is_rollback?: boolean | null
          kernel_prompt?: string | null
          rollback_from_version?: number | null
          tool_triggers?: Json | null
          version_number?: number
          wizard_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_versions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agent_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agents: {
        Row: {
          agent_mode: string | null
          agent_type: string
          ai_model: string | null
          ai_provider: string | null
          api_key: string | null
          block_recovery_template_id: string | null
          compliance_rules: Json | null
          created_at: string | null
          current_version: number | null
          custom_instructions: string | null
          distribution_day: string | null
          distribution_day_count: number
          distribution_mode: string
          distribution_sequence: number
          distribution_value: number | null
          empathy_level: number | null
          enabled_tools: Json | null
          feedback_history: Json | null
          feedback_rules: Json | null
          followup_delays_minutes: number[]
          followup_enabled: boolean
          followup_optout_attempt: number | null
          formatting_rules: Json | null
          goal: string
          greeting_message: string | null
          handoff_ack_message: string | null
          id: string
          is_enabled: boolean
          max_messages_per_conversation: number | null
          model: string | null
          name: string
          organization_id: string
          out_of_hours_message: string | null
          presents_as_assistant: boolean
          provider: string | null
          tone: string
          tool_settings: Json | null
          tool_triggers: Json | null
          updated_at: string | null
          wizard_data: Json | null
          working_hours: Json | null
        }
        ComputedFields: never
        Insert: {
          agent_mode?: string | null
          agent_type?: string
          ai_model?: string | null
          ai_provider?: string | null
          api_key?: string | null
          block_recovery_template_id?: string | null
          compliance_rules?: Json | null
          created_at?: string | null
          current_version?: number | null
          custom_instructions?: string | null
          distribution_day?: string | null
          distribution_day_count?: number
          distribution_mode?: string
          distribution_sequence?: number
          distribution_value?: number | null
          empathy_level?: number | null
          enabled_tools?: Json | null
          feedback_history?: Json | null
          feedback_rules?: Json | null
          followup_delays_minutes?: number[]
          followup_enabled?: boolean
          followup_optout_attempt?: number | null
          formatting_rules?: Json | null
          goal?: string
          greeting_message?: string | null
          handoff_ack_message?: string | null
          id?: string
          is_enabled?: boolean
          max_messages_per_conversation?: number | null
          model?: string | null
          name?: string
          organization_id: string
          out_of_hours_message?: string | null
          presents_as_assistant?: boolean
          provider?: string | null
          tone?: string
          tool_settings?: Json | null
          tool_triggers?: Json | null
          updated_at?: string | null
          wizard_data?: Json | null
          working_hours?: Json | null
        }
        Update: {
          agent_mode?: string | null
          agent_type?: string
          ai_model?: string | null
          ai_provider?: string | null
          api_key?: string | null
          block_recovery_template_id?: string | null
          compliance_rules?: Json | null
          created_at?: string | null
          current_version?: number | null
          custom_instructions?: string | null
          distribution_day?: string | null
          distribution_day_count?: number
          distribution_mode?: string
          distribution_sequence?: number
          distribution_value?: number | null
          empathy_level?: number | null
          enabled_tools?: Json | null
          feedback_history?: Json | null
          feedback_rules?: Json | null
          followup_delays_minutes?: number[]
          followup_enabled?: boolean
          followup_optout_attempt?: number | null
          formatting_rules?: Json | null
          goal?: string
          greeting_message?: string | null
          handoff_ack_message?: string | null
          id?: string
          is_enabled?: boolean
          max_messages_per_conversation?: number | null
          model?: string | null
          name?: string
          organization_id?: string
          out_of_hours_message?: string | null
          presents_as_assistant?: boolean
          provider?: string | null
          tone?: string
          tool_settings?: Json | null
          tool_triggers?: Json | null
          updated_at?: string | null
          wizard_data?: Json | null
          working_hours?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agents_block_recovery_template_id_fkey"
            columns: ["block_recovery_template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_interaction_logs: {
        Row: {
          contact_id: string | null
          created_at: string | null
          detected_intent: string | null
          estimated_cost_usd: number | null
          final_response: string | null
          generation_latency_ms: number | null
          generation_model: string | null
          guard_input_tokens: number | null
          guard_model: string | null
          guard_output_tokens: number | null
          id: string
          input_guard_latency_ms: number | null
          input_guard_result: Json | null
          input_tokens: number | null
          organization_id: string | null
          output_guard_latency_ms: number | null
          output_guard_result: Json | null
          output_tokens: number | null
          provider: string | null
          rag_chunks_used: Json | null
          rag_latency_ms: number | null
          rag_products_detected: string[] | null
          rag_query: string | null
          raw_response: string | null
          system_prompt_hash: string | null
          thread_id: string | null
          tool_iterations: number | null
          tools_used: Json | null
          total_latency_ms: number | null
          user_message: string
          was_rewritten: boolean | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string | null
          detected_intent?: string | null
          estimated_cost_usd?: number | null
          final_response?: string | null
          generation_latency_ms?: number | null
          generation_model?: string | null
          guard_input_tokens?: number | null
          guard_model?: string | null
          guard_output_tokens?: number | null
          id?: string
          input_guard_latency_ms?: number | null
          input_guard_result?: Json | null
          input_tokens?: number | null
          organization_id?: string | null
          output_guard_latency_ms?: number | null
          output_guard_result?: Json | null
          output_tokens?: number | null
          provider?: string | null
          rag_chunks_used?: Json | null
          rag_latency_ms?: number | null
          rag_products_detected?: string[] | null
          rag_query?: string | null
          raw_response?: string | null
          system_prompt_hash?: string | null
          thread_id?: string | null
          tool_iterations?: number | null
          tools_used?: Json | null
          total_latency_ms?: number | null
          user_message: string
          was_rewritten?: boolean | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string | null
          detected_intent?: string | null
          estimated_cost_usd?: number | null
          final_response?: string | null
          generation_latency_ms?: number | null
          generation_model?: string | null
          guard_input_tokens?: number | null
          guard_model?: string | null
          guard_output_tokens?: number | null
          id?: string
          input_guard_latency_ms?: number | null
          input_guard_result?: Json | null
          input_tokens?: number | null
          organization_id?: string | null
          output_guard_latency_ms?: number | null
          output_guard_result?: Json | null
          output_tokens?: number | null
          provider?: string | null
          rag_chunks_used?: Json | null
          rag_latency_ms?: number | null
          rag_products_detected?: string[] | null
          rag_query?: string | null
          raw_response?: string | null
          system_prompt_hash?: string | null
          thread_id?: string | null
          tool_iterations?: number | null
          tools_used?: Json | null
          total_latency_ms?: number | null
          user_message?: string
          was_rewritten?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_interaction_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_interaction_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_interaction_logs_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_logs: {
        Row: {
          action: string
          completion_tokens: number | null
          cost_meta: Json | null
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          estimated_cost_usd: number | null
          id: string
          integration_slug: string
          job_id: string | null
          model_used: string
          organization_id: string
          prompt_tokens: number | null
          provider: string | null
          source: string | null
          total_tokens: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          completion_tokens?: number | null
          cost_meta?: Json | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          estimated_cost_usd?: number | null
          id?: string
          integration_slug: string
          job_id?: string | null
          model_used: string
          organization_id: string
          prompt_tokens?: number | null
          provider?: string | null
          source?: string | null
          total_tokens?: number | null
          user_id?: string | null
        }
        Update: {
          action?: string
          completion_tokens?: number | null
          cost_meta?: Json | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          estimated_cost_usd?: number | null
          id?: string
          integration_slug?: string
          job_id?: string | null
          model_used?: string
          organization_id?: string
          prompt_tokens?: number | null
          provider?: string | null
          source?: string | null
          total_tokens?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "intelligence_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      audio_record_events: {
        Row: {
          browser: string | null
          created_at: string
          duration_ms: number | null
          endpoint_id: string | null
          error: string | null
          event: string
          id: string
          metadata: Json | null
          mime_type: string | null
          organization_id: string | null
          size_bytes: number | null
          thread_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          created_at?: string
          duration_ms?: number | null
          endpoint_id?: string | null
          error?: string | null
          event: string
          id?: string
          metadata?: Json | null
          mime_type?: string | null
          organization_id?: string | null
          size_bytes?: number | null
          thread_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          browser?: string | null
          created_at?: string
          duration_ms?: number | null
          endpoint_id?: string | null
          error?: string | null
          event?: string
          id?: string
          metadata?: Json | null
          mime_type?: string | null
          organization_id?: string | null
          size_bytes?: number | null
          thread_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audio_transcriptions: {
        Row: {
          created_at: string
          id: string
          language: string | null
          message_id: string
          organization_id: string
          provider: string
          raw_response: Json | null
          transcript: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          language?: string | null
          message_id: string
          organization_id: string
          provider: string
          raw_response?: Json | null
          transcript?: string
          version: string
        }
        Update: {
          created_at?: string
          id?: string
          language?: string | null
          message_id?: string
          organization_id?: string
          provider?: string
          raw_response?: Json | null
          transcript?: string
          version?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          changed_by_user_id: string | null
          created_at: string | null
          entity_id: string | null
          entity_type: string
          id: string
          new_data: Json | null
          old_data: Json | null
          organization_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by_user_id?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string | null
        }
        Update: {
          action?: string
          changed_by_user_id?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_changed_by_user_id_fkey"
            columns: ["changed_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_meta_backfill_2026_05_28_contacts: {
        Row: {
          attribution_path: string[] | null
          contact_id: string
          email: string | null
          full_name: string | null
          job_id: string | null
          metadata: Json | null
          organization_id: string
          phone: string | null
          snapshot_at: string
          source: string | null
          source_external_id: string | null
        }
        ComputedFields: never
        Insert: {
          attribution_path?: string[] | null
          contact_id: string
          email?: string | null
          full_name?: string | null
          job_id?: string | null
          metadata?: Json | null
          organization_id: string
          phone?: string | null
          snapshot_at?: string
          source?: string | null
          source_external_id?: string | null
        }
        Update: {
          attribution_path?: string[] | null
          contact_id?: string
          email?: string | null
          full_name?: string | null
          job_id?: string | null
          metadata?: Json | null
          organization_id?: string
          phone?: string | null
          snapshot_at?: string
          source?: string | null
          source_external_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "backup_meta_backfill_2026_05_28_contacts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "admin_one_off_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_enrollments: {
        Row: {
          cadence_id: string
          contact_id: string
          end_reason: string | null
          ended_at: string | null
          enrolled_at: string
          enrolled_by: string | null
          id: string
          last_reply_at: string | null
          opportunity_id: string
          organization_id: string
          paused_at: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_id: string
          contact_id: string
          end_reason?: string | null
          ended_at?: string | null
          enrolled_at?: string
          enrolled_by?: string | null
          id?: string
          last_reply_at?: string | null
          opportunity_id: string
          organization_id: string
          paused_at?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          cadence_id?: string
          contact_id?: string
          end_reason?: string | null
          ended_at?: string | null
          enrolled_at?: string
          enrolled_by?: string | null
          id?: string
          last_reply_at?: string | null
          opportunity_id?: string
          organization_id?: string
          paused_at?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_enrollments_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_enrollments_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_enrollments_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_enrollments_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "cadence_enrollments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_sends: {
        Row: {
          attempts: number
          claimed_at: string | null
          contact_id: string
          created_at: string
          enrollment_id: string
          id: string
          is_marketing: boolean
          kind: string
          message_id: string | null
          opportunity_id: string
          organization_id: string
          result_reason: string | null
          scheduled_at: string
          sent_at: string | null
          status: string
          step_id: string | null
          task_id: string | null
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          contact_id: string
          created_at?: string
          enrollment_id: string
          id?: string
          is_marketing?: boolean
          kind: string
          message_id?: string | null
          opportunity_id: string
          organization_id: string
          result_reason?: string | null
          scheduled_at: string
          sent_at?: string | null
          status?: string
          step_id?: string | null
          task_id?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          contact_id?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          is_marketing?: boolean
          kind?: string
          message_id?: string | null
          opportunity_id?: string
          organization_id?: string
          result_reason?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          step_id?: string | null
          task_id?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_sends_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_sends_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "cadence_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_sends_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_sends_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "cadence_sends_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_sends_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "cadence_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_steps: {
        Row: {
          cadence_id: string
          condition: Json | null
          created_at: string
          delay_minutes: number
          email_template_id: string | null
          id: string
          ignore_send_window: boolean
          is_marketing: boolean
          kind: string
          organization_id: string
          position: number
          task_description: string | null
          task_due_minutes: number
          task_priority: string
          task_title: string | null
          template_id: string | null
          template_variables: NonNullable<Json>
          timing: string
          timing_field_id: string | null
          timing_local_time: string
          timing_offset_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_id: string
          condition?: Json | null
          created_at?: string
          delay_minutes?: number
          email_template_id?: string | null
          id?: string
          ignore_send_window?: boolean
          is_marketing?: boolean
          kind: string
          organization_id: string
          position?: number
          task_description?: string | null
          task_due_minutes?: number
          task_priority?: string
          task_title?: string | null
          template_id?: string | null
          template_variables?: NonNullable<Json>
          timing?: string
          timing_field_id?: string | null
          timing_local_time?: string
          timing_offset_minutes?: number
          updated_at?: string
        }
        Update: {
          cadence_id?: string
          condition?: Json | null
          created_at?: string
          delay_minutes?: number
          email_template_id?: string | null
          id?: string
          ignore_send_window?: boolean
          is_marketing?: boolean
          kind?: string
          organization_id?: string
          position?: number
          task_description?: string | null
          task_due_minutes?: number
          task_priority?: string
          task_title?: string | null
          template_id?: string | null
          template_variables?: NonNullable<Json>
          timing?: string
          timing_field_id?: string | null
          timing_local_time?: string
          timing_offset_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_steps_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_steps_email_template_id_fkey"
            columns: ["email_template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_steps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_steps_timing_field_id_fkey"
            columns: ["timing_field_id"]
            isOneToOne: false
            referencedRelation: "custom_field_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      cadences: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          description: string | null
          exit_on_stage_change: boolean
          id: string
          is_active: boolean
          name: string
          on_reply: string
          organization_id: string
          send_windows: Json | null
          trigger_field_id: string | null
          trigger_field_value: string | null
          trigger_stage_id: string | null
          trigger_type: string
          updated_at: string
          weekly_marketing_limit: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          exit_on_stage_change?: boolean
          id?: string
          is_active?: boolean
          name: string
          on_reply?: string
          organization_id: string
          send_windows?: Json | null
          trigger_field_id?: string | null
          trigger_field_value?: string | null
          trigger_stage_id?: string | null
          trigger_type?: string
          updated_at?: string
          weekly_marketing_limit?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          exit_on_stage_change?: boolean
          id?: string
          is_active?: boolean
          name?: string
          on_reply?: string
          organization_id?: string
          send_windows?: Json | null
          trigger_field_id?: string | null
          trigger_field_value?: string | null
          trigger_stage_id?: string | null
          trigger_type?: string
          updated_at?: string
          weekly_marketing_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cadences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadences_trigger_field_id_fkey"
            columns: ["trigger_field_id"]
            isOneToOne: false
            referencedRelation: "custom_field_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadences_trigger_stage_id_fkey"
            columns: ["trigger_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      call_attempts: {
        Row: {
          answered_at: string | null
          attempt_number: number
          call_id: string
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          failure_reason: string | null
          id: string
          organization_id: string
          provider: string
          provider_call_sid: string | null
          started_at: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          attempt_number: number
          call_id: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          failure_reason?: string | null
          id?: string
          organization_id: string
          provider?: string
          provider_call_sid?: string | null
          started_at?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          answered_at?: string | null
          attempt_number?: number
          call_id?: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          failure_reason?: string | null
          id?: string
          organization_id?: string
          provider?: string
          provider_call_sid?: string | null
          started_at?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_attempts_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_attempts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      call_recordings: {
        Row: {
          call_attempt_id: string | null
          call_id: string
          call_transfer_leg_id: string | null
          created_at: string | null
          duration_seconds: number | null
          file_size_bytes: number | null
          id: string
          organization_id: string
          recording_sid: string
          recording_url: string
          segment_type: string
          storage_path: string | null
          transcription: string | null
          transcription_segments: Json | null
        }
        ComputedFields: never
        Insert: {
          call_attempt_id?: string | null
          call_id: string
          call_transfer_leg_id?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          file_size_bytes?: number | null
          id?: string
          organization_id: string
          recording_sid: string
          recording_url: string
          segment_type?: string
          storage_path?: string | null
          transcription?: string | null
          transcription_segments?: Json | null
        }
        Update: {
          call_attempt_id?: string | null
          call_id?: string
          call_transfer_leg_id?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          file_size_bytes?: number | null
          id?: string
          organization_id?: string
          recording_sid?: string
          recording_url?: string
          segment_type?: string
          storage_path?: string | null
          transcription?: string | null
          transcription_segments?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "call_recordings_call_attempt_id_fkey"
            columns: ["call_attempt_id"]
            isOneToOne: false
            referencedRelation: "call_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_call_transfer_leg_id_fkey"
            columns: ["call_transfer_leg_id"]
            isOneToOne: false
            referencedRelation: "call_transfer_legs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transfer_commands: {
        Row: {
          action: string
          completed_at: string | null
          created_at: string
          error_code: string | null
          expected_version: number | null
          id: string
          organization_id: string
          request_id: string
          requested_by_user_id: string
          response: Json | null
          status: string
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          expected_version?: number | null
          id?: string
          organization_id: string
          request_id: string
          requested_by_user_id: string
          response?: Json | null
          status?: string
          transfer_id: string
        }
        Update: {
          action?: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          expected_version?: number | null
          id?: string
          organization_id?: string
          request_id?: string
          requested_by_user_id?: string
          response?: Json | null
          status?: string
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_transfer_commands_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfer_commands_requested_by_user_id_fkey"
            columns: ["requested_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfer_commands_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "call_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transfer_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          organization_id: string
          payload: NonNullable<Json>
          provider: string
          provider_event_key: string
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          organization_id: string
          payload?: NonNullable<Json>
          provider?: string
          provider_event_key: string
          transfer_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          organization_id?: string
          payload?: NonNullable<Json>
          provider?: string
          provider_event_key?: string
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_transfer_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfer_events_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "call_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transfer_legs: {
        Row: {
          answered_at: string | null
          call_id: string
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          failure_reason: string | null
          id: string
          organization_id: string
          provider: string
          provider_call_sid: string | null
          role: string
          sequence: number
          started_at: string
          status: string
          transfer_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          call_id: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          failure_reason?: string | null
          id?: string
          organization_id: string
          provider?: string
          provider_call_sid?: string | null
          role: string
          sequence?: number
          started_at?: string
          status?: string
          transfer_id: string
          user_id?: string | null
        }
        Update: {
          answered_at?: string | null
          call_id?: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          failure_reason?: string | null
          id?: string
          organization_id?: string
          provider?: string
          provider_call_sid?: string | null
          role?: string
          sequence?: number
          started_at?: string
          status?: string
          transfer_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_transfer_legs_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfer_legs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfer_legs_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "call_transfers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfer_legs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transfers: {
        Row: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          active_user_id?: string | null
          call_id: string
          client_request_id?: string | null
          completed_at?: string | null
          consult_parent_call_sid?: string | null
          consult_target_call_sid?: string | null
          consultation_sequence?: number
          created_at?: string
          customer_call_sid: string
          customer_queued_at?: string | null
          failure_reason?: string | null
          id?: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid?: string | null
          provider?: string
          provider_cleanup_pending?: boolean
          provider_queue_sid?: string | null
          queue_name: string
          result?: string | null
          started_at?: string
          state?: string
          target_answered_at?: string | null
          target_user_id?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          active_user_id?: string | null
          call_id?: string
          client_request_id?: string | null
          completed_at?: string | null
          consult_parent_call_sid?: string | null
          consult_target_call_sid?: string | null
          consultation_sequence?: number
          created_at?: string
          customer_call_sid?: string
          customer_queued_at?: string | null
          failure_reason?: string | null
          id?: string
          initiated_by_user_id?: string
          organization_id?: string
          original_agent_call_sid?: string | null
          provider?: string
          provider_cleanup_pending?: boolean
          provider_queue_sid?: string | null
          queue_name?: string
          result?: string | null
          started_at?: string
          state?: string
          target_answered_at?: string | null
          target_user_id?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_transfers_active_user_id_fkey"
            columns: ["active_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfers_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfers_initiated_by_user_id_fkey"
            columns: ["initiated_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transfers_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      calls: {
        Row: {
          active_transfer_id: string | null
          answered_at: string | null
          answered_by_user_id: string | null
          call_sid: string | null
          call_type: string | null
          contact_id: string | null
          created_at: string | null
          current_agent_user_id: string | null
          deleted_at: string | null
          direction: string
          duration_seconds: number | null
          ended_at: string | null
          from_number: string | null
          id: string
          initiated_by_user_id: string | null
          is_sample: boolean | null
          missed_task_id: string | null
          notes: string | null
          opportunity_id: string | null
          organization_id: string
          phone_number_id: string | null
          provider: string
          provider_parent_call_id: string | null
          result: string | null
          scheduled_at: string | null
          started_at: string | null
          status: string | null
          to_number: string | null
          transfer_status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_transfer_id?: string | null
          answered_at?: string | null
          answered_by_user_id?: string | null
          call_sid?: string | null
          call_type?: string | null
          contact_id?: string | null
          created_at?: string | null
          current_agent_user_id?: string | null
          deleted_at?: string | null
          direction: string
          duration_seconds?: number | null
          ended_at?: string | null
          from_number?: string | null
          id?: string
          initiated_by_user_id?: string | null
          is_sample?: boolean | null
          missed_task_id?: string | null
          notes?: string | null
          opportunity_id?: string | null
          organization_id: string
          phone_number_id?: string | null
          provider?: string
          provider_parent_call_id?: string | null
          result?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string | null
          to_number?: string | null
          transfer_status?: string | null
          user_id: string
        }
        Update: {
          active_transfer_id?: string | null
          answered_at?: string | null
          answered_by_user_id?: string | null
          call_sid?: string | null
          call_type?: string | null
          contact_id?: string | null
          created_at?: string | null
          current_agent_user_id?: string | null
          deleted_at?: string | null
          direction?: string
          duration_seconds?: number | null
          ended_at?: string | null
          from_number?: string | null
          id?: string
          initiated_by_user_id?: string | null
          is_sample?: boolean | null
          missed_task_id?: string | null
          notes?: string | null
          opportunity_id?: string | null
          organization_id?: string
          phone_number_id?: string | null
          provider?: string
          provider_parent_call_id?: string | null
          result?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string | null
          to_number?: string | null
          transfer_status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calls_active_transfer_id_fkey"
            columns: ["active_transfer_id"]
            isOneToOne: false
            referencedRelation: "call_transfers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_answered_by_user_id_fkey"
            columns: ["answered_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_current_agent_user_id_fkey"
            columns: ["current_agent_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_initiated_by_user_id_fkey"
            columns: ["initiated_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_missed_task_id_fkey"
            columns: ["missed_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "calls_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_phone_number_id_fkey"
            columns: ["phone_number_id"]
            isOneToOne: false
            referencedRelation: "organization_phone_numbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      capi_event_log: {
        Row: {
          attempt_count: number
          contact_id: string | null
          created_at: string
          event_id: string
          event_name: string
          event_source_url: string | null
          event_time: string
          id: string
          last_attempt_at: string | null
          meta_error: string | null
          meta_response: Json | null
          next_retry_at: string | null
          opportunity_id: string | null
          organization_id: string
          payload: NonNullable<Json>
          status: string
          test_event_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          contact_id?: string | null
          created_at?: string
          event_id: string
          event_name: string
          event_source_url?: string | null
          event_time: string
          id?: string
          last_attempt_at?: string | null
          meta_error?: string | null
          meta_response?: Json | null
          next_retry_at?: string | null
          opportunity_id?: string | null
          organization_id: string
          payload: NonNullable<Json>
          status?: string
          test_event_code?: string | null
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          contact_id?: string | null
          created_at?: string
          event_id?: string
          event_name?: string
          event_source_url?: string | null
          event_time?: string
          id?: string
          last_attempt_at?: string | null
          meta_error?: string | null
          meta_response?: Json | null
          next_retry_at?: string | null
          opportunity_id?: string | null
          organization_id?: string
          payload?: NonNullable<Json>
          status?: string
          test_event_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "capi_event_log_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capi_event_log_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capi_event_log_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "capi_event_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      capi_event_rules: {
        Row: {
          created_at: string
          currency: string
          event_name: string
          fixed_value: number | null
          id: string
          is_active: boolean
          organization_id: string
          stage_id: string | null
          trigger_type: string
          updated_at: string
          value_mode: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          event_name: string
          fixed_value?: number | null
          id?: string
          is_active?: boolean
          organization_id: string
          stage_id?: string | null
          trigger_type: string
          updated_at?: string
          value_mode?: string
        }
        Update: {
          created_at?: string
          currency?: string
          event_name?: string
          fixed_value?: number | null
          id?: string
          is_active?: boolean
          organization_id?: string
          stage_id?: string | null
          trigger_type?: string
          updated_at?: string
          value_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "capi_event_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capi_event_rules_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      capi_org_settings: {
        Row: {
          created_at: string
          event_format: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_format?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_format?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "capi_org_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      classification_calibration_versions: {
        Row: {
          based_on_id: string | null
          content: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          motor_version: string
          note: string | null
          number: number
          organization_id: string
          published_at: string | null
          published_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          based_on_id?: string | null
          content: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          motor_version: string
          note?: string | null
          number: number
          organization_id: string
          published_at?: string | null
          published_by?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          based_on_id?: string | null
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          motor_version?: string
          note?: string | null
          number?: number
          organization_id?: string
          published_at?: string | null
          published_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classification_calibration_versions_based_on_id_fkey"
            columns: ["based_on_id"]
            isOneToOne: false
            referencedRelation: "classification_calibration_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_calibration_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_calibration_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_calibration_versions_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      classification_correction_requests: {
        Row: {
          classification_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          organization_id: string
          reason: string | null
          replacement_id: string | null
          seller_user_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          classification_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          organization_id: string
          reason?: string | null
          replacement_id?: string | null
          seller_user_id: string
          status?: string
        }
        Update: {
          classification_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          organization_id?: string
          reason?: string | null
          replacement_id?: string | null
          seller_user_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "classification_correction_requests_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: false
            referencedRelation: "process_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_correction_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_correction_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_correction_requests_replacement_id_fkey"
            columns: ["replacement_id"]
            isOneToOne: false
            referencedRelation: "process_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_correction_requests_seller_user_id_fkey"
            columns: ["seller_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      classification_outcomes: {
        Row: {
          amount: number | null
          cnj_number: string | null
          created_at: string
          created_by: string | null
          decided_on: string | null
          id: string
          opportunity_id: string
          organization_id: string
          result: string
          source: string | null
          thesis: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          cnj_number?: string | null
          created_at?: string
          created_by?: string | null
          decided_on?: string | null
          id?: string
          opportunity_id: string
          organization_id: string
          result: string
          source?: string | null
          thesis: string
        }
        Update: {
          amount?: number | null
          cnj_number?: string | null
          created_at?: string
          created_by?: string | null
          decided_on?: string | null
          id?: string
          opportunity_id?: string
          organization_id?: string
          result?: string
          source?: string | null
          thesis?: string
        }
        Relationships: [
          {
            foreignKeyName: "classification_outcomes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classification_outcomes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portal_chat_events: {
        Row: {
          assigned_user_id: string | null
          conversation_id: string
          created_at: string
          last_event: string
          last_from: string
          last_message_at: string
          organization_id: string
          seialz_contact_id: string
          unread_for_staff: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_user_id?: string | null
          conversation_id: string
          created_at?: string
          last_event: string
          last_from: string
          last_message_at: string
          organization_id: string
          seialz_contact_id: string
          unread_for_staff?: number
          updated_at?: string
        }
        Update: {
          assigned_user_id?: string | null
          conversation_id?: string
          created_at?: string
          last_event?: string
          last_from?: string
          last_message_at?: string
          organization_id?: string
          seialz_contact_id?: string
          unread_for_staff?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portal_chat_events_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portal_chat_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portal_chat_events_seialz_contact_id_fkey"
            columns: ["seialz_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portal_otp_log: {
        Row: {
          contact_id: string
          created_at: string
          id: string
          meta_message_id: string | null
          organization_id: string
          phone_last4: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          id?: string
          meta_message_id?: string | null
          organization_id: string
          phone_last4?: string | null
          status: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          id?: string
          meta_message_id?: string | null
          organization_id?: string
          phone_last4?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portal_otp_log_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_portal_otp_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_attribution_history: {
        Row: {
          actor_id: string | null
          after_data: NonNullable<Json>
          before_data: Json | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          organization_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          after_data: NonNullable<Json>
          before_data?: Json | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          organization_id: string
          reason: string
        }
        Update: {
          actor_id?: string | null
          after_data?: NonNullable<Json>
          before_data?: Json | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          organization_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_attribution_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_attributions: {
        Row: {
          campaign_id: string | null
          channel: string | null
          details: NonNullable<Json>
          entity_id: string
          entity_type: string
          event_id: string | null
          id: string
          method: string
          organization_id: string
          origin_id: string | null
          pending: boolean
          revision: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          channel?: string | null
          details?: NonNullable<Json>
          entity_id: string
          entity_type: string
          event_id?: string | null
          id?: string
          method: string
          organization_id: string
          origin_id?: string | null
          pending?: boolean
          revision?: number
          updated_at?: string
        }
        Update: {
          campaign_id?: string | null
          channel?: string | null
          details?: NonNullable<Json>
          entity_id?: string
          entity_type?: string
          event_id?: string | null
          id?: string
          method?: string
          organization_id?: string
          origin_id?: string | null
          pending?: boolean
          revision?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_attributions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_attributions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "commercial_attributions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "commercial_attributions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "commercial_origin_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_attributions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_attributions_organization_id_origin_id_fkey"
            columns: ["organization_id", "origin_id"]
            isOneToOne: false
            referencedRelation: "commercial_origins"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      commercial_history_jobs: {
        Row: {
          cursor_id: string | null
          examined: number
          finished_at: string | null
          last_error: string | null
          organization_id: string
          requested_at: string
          status: string
          updated: number
        }
        ComputedFields: never
        Insert: {
          cursor_id?: string | null
          examined?: number
          finished_at?: string | null
          last_error?: string | null
          organization_id: string
          requested_at?: string
          status?: string
          updated?: number
        }
        Update: {
          cursor_id?: string | null
          examined?: number
          finished_at?: string | null
          last_error?: string | null
          organization_id?: string
          requested_at?: string
          status?: string
          updated?: number
        }
        Relationships: [
          {
            foreignKeyName: "commercial_history_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_message_rules: {
        Row: {
          active: boolean
          campaign_id: string | null
          endpoint_id: string | null
          id: string
          name: string
          operator: string
          organization_id: string
          origin_id: string
          pattern: string
          priority: number
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          campaign_id?: string | null
          endpoint_id?: string | null
          id?: string
          name: string
          operator: string
          organization_id: string
          origin_id: string
          pattern: string
          priority?: number
          updated_at?: string
          version?: number
        }
        Update: {
          active?: boolean
          campaign_id?: string | null
          endpoint_id?: string | null
          id?: string
          name?: string
          operator?: string
          organization_id?: string
          origin_id?: string
          pattern?: string
          priority?: number
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "commercial_message_rules_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_message_rules_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "commercial_message_rules_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "commercial_message_rules_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_message_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_message_rules_organization_id_origin_id_fkey"
            columns: ["organization_id", "origin_id"]
            isOneToOne: false
            referencedRelation: "commercial_origins"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      commercial_origin_events: {
        Row: {
          channel: string
          contact_id: string
          endpoint_id: string | null
          entry_verified: boolean
          evidence: NonNullable<Json>
          external_key: string
          first_contact_entry: boolean
          id: string
          message_id: string | null
          occurred_at: string
          opportunity_id: string | null
          organization_id: string
          process_error: string | null
          processed_at: string | null
          result: NonNullable<Json>
          text_content: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          contact_id: string
          endpoint_id?: string | null
          entry_verified?: boolean
          evidence?: NonNullable<Json>
          external_key: string
          first_contact_entry?: boolean
          id?: string
          message_id?: string | null
          occurred_at: string
          opportunity_id?: string | null
          organization_id: string
          process_error?: string | null
          processed_at?: string | null
          result?: NonNullable<Json>
          text_content?: string | null
        }
        Update: {
          channel?: string
          contact_id?: string
          endpoint_id?: string | null
          entry_verified?: boolean
          evidence?: NonNullable<Json>
          external_key?: string
          first_contact_entry?: boolean
          id?: string
          message_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id?: string
          process_error?: string | null
          processed_at?: string | null
          result?: NonNullable<Json>
          text_content?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commercial_origin_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_origin_events_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_origin_events_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_origin_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_origin_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "commercial_origin_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_origin_settings: {
        Row: {
          enabled: boolean
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          organization_id: string
        }
        Update: {
          enabled?: boolean
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_origin_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_origins: {
        Row: {
          active: boolean
          code: string
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          active?: boolean
          code?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_origins_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_endpoints: {
        Row: {
          assigned_user_id: string | null
          channel: string
          coexistence_enabled: boolean
          created_at: string
          current_tier: number | null
          default_context_type: string
          display_name: string | null
          external_account_id: string | null
          external_address: string | null
          id: string
          inbound_settings: Json | null
          is_active: boolean
          messaging_limit_per_24h: number | null
          metadata: NonNullable<Json>
          organization_id: string
          organization_integration_id: string | null
          provider: string
          purpose: string
          quality_rating: string | null
          requires_template_outside_window: boolean
          sender_sid: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_user_id?: string | null
          channel: string
          coexistence_enabled?: boolean
          created_at?: string
          current_tier?: number | null
          default_context_type?: string
          display_name?: string | null
          external_account_id?: string | null
          external_address?: string | null
          id?: string
          inbound_settings?: Json | null
          is_active?: boolean
          messaging_limit_per_24h?: number | null
          metadata?: NonNullable<Json>
          organization_id: string
          organization_integration_id?: string | null
          provider?: string
          purpose?: string
          quality_rating?: string | null
          requires_template_outside_window?: boolean
          sender_sid?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_user_id?: string | null
          channel?: string
          coexistence_enabled?: boolean
          created_at?: string
          current_tier?: number | null
          default_context_type?: string
          display_name?: string | null
          external_account_id?: string | null
          external_address?: string | null
          id?: string
          inbound_settings?: Json | null
          is_active?: boolean
          messaging_limit_per_24h?: number | null
          metadata?: NonNullable<Json>
          organization_id?: string
          organization_integration_id?: string | null
          provider?: string
          purpose?: string
          quality_rating?: string | null
          requires_template_outside_window?: boolean
          sender_sid?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_endpoints_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_endpoints_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_endpoints_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_endpoints_purpose_audit: {
        Row: {
          changed_at: string
          endpoint_id: string
          id: string
          migration_version: string
          new_purpose: string
          old_purpose: string | null
          organization_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          endpoint_id: string
          id?: string
          migration_version: string
          new_purpose: string
          old_purpose?: string | null
          organization_id: string
          reason: string
        }
        Update: {
          changed_at?: string
          endpoint_id?: string
          id?: string
          migration_version?: string
          new_purpose?: string
          old_purpose?: string | null
          organization_id?: string
          reason?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          address_city: string | null
          address_complement: string | null
          address_country_code: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          cnpj: string | null
          company_size: string | null
          created_at: string | null
          deleted_at: string | null
          domain: string | null
          email: string | null
          id: string
          legal_name: string | null
          legal_nature: string | null
          name: string
          opened_at: string | null
          organization_id: string
          phone: string | null
          primary_cnae_code: string | null
          primary_cnae_description: string | null
          registration_status: string | null
          source: string | null
          source_external_id: string | null
          trade_name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_country_code?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          cnpj?: string | null
          company_size?: string | null
          created_at?: string | null
          deleted_at?: string | null
          domain?: string | null
          email?: string | null
          id?: string
          legal_name?: string | null
          legal_nature?: string | null
          name: string
          opened_at?: string | null
          organization_id: string
          phone?: string | null
          primary_cnae_code?: string | null
          primary_cnae_description?: string | null
          registration_status?: string | null
          source?: string | null
          source_external_id?: string | null
          trade_name?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_country_code?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          cnpj?: string | null
          company_size?: string | null
          created_at?: string | null
          deleted_at?: string | null
          domain?: string | null
          email?: string | null
          id?: string
          legal_name?: string | null
          legal_nature?: string | null
          name?: string
          opened_at?: string | null
          organization_id?: string
          phone?: string | null
          primary_cnae_code?: string | null
          primary_cnae_description?: string | null
          registration_status?: string | null
          source?: string | null
          source_external_id?: string | null
          trade_name?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_blocks: {
        Row: {
          attempted_by_user_id: string | null
          block_reason: string
          contact_id: string | null
          created_at: string
          endpoint_id: string | null
          id: string
          organization_id: string
          source_component: string | null
          template_id: string | null
          template_name: string | null
          thread_id: string | null
          window_state: Json | null
        }
        ComputedFields: never
        Insert: {
          attempted_by_user_id?: string | null
          block_reason: string
          contact_id?: string | null
          created_at?: string
          endpoint_id?: string | null
          id?: string
          organization_id: string
          source_component?: string | null
          template_id?: string | null
          template_name?: string | null
          thread_id?: string | null
          window_state?: Json | null
        }
        Update: {
          attempted_by_user_id?: string | null
          block_reason?: string
          contact_id?: string | null
          created_at?: string
          endpoint_id?: string | null
          id?: string
          organization_id?: string
          source_component?: string | null
          template_id?: string | null
          template_name?: string | null
          thread_id?: string | null
          window_state?: Json | null
        }
        Relationships: []
      }
      contact_consent_events: {
        Row: {
          actor_user_id: string | null
          channel: string
          contact_id: string
          id: string
          occurred_at: string
          organization_id: string
          previous_status: string | null
          purpose: string
          source: string
          source_detail: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          channel: string
          contact_id: string
          id?: string
          occurred_at?: string
          organization_id: string
          previous_status?: string | null
          purpose: string
          source: string
          source_detail?: string | null
          status: string
        }
        Update: {
          actor_user_id?: string | null
          channel?: string
          contact_id?: string
          id?: string
          occurred_at?: string
          organization_id?: string
          previous_status?: string | null
          purpose?: string
          source?: string
          source_detail?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_consent_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_consent_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_consents: {
        Row: {
          channel: string
          contact_id: string
          id: string
          organization_id: string
          purpose: string
          source: string
          source_detail: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          contact_id: string
          id?: string
          organization_id: string
          purpose?: string
          source: string
          source_detail?: string | null
          status: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          channel?: string
          contact_id?: string
          id?: string
          organization_id?: string
          purpose?: string
          source?: string
          source_detail?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_consents_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_consents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_identity_profiles: {
        Row: {
          birth_date: string | null
          contact_id: string
          cpf_registration_status: string | null
          cpf_verification_status: Database["public"]["Enums"]["cpf_verification_status"]
          cpf_verified_at: string | null
          created_at: string
          id: string
          last_attempt_retryable: boolean
          last_error_code: string | null
          last_failure_class: string | null
          last_provider_code: string | null
          last_provider_http_status: number | null
          last_provider_message: string | null
          last_verification_attempt_at: string | null
          mother_name: string | null
          organization_id: string
          sex: string | null
          updated_at: string
          verification_provider: string | null
          verification_provider_version: string | null
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          contact_id: string
          cpf_registration_status?: string | null
          cpf_verification_status?: Database["public"]["Enums"]["cpf_verification_status"]
          cpf_verified_at?: string | null
          created_at?: string
          id?: string
          last_attempt_retryable?: boolean
          last_error_code?: string | null
          last_failure_class?: string | null
          last_provider_code?: string | null
          last_provider_http_status?: number | null
          last_provider_message?: string | null
          last_verification_attempt_at?: string | null
          mother_name?: string | null
          organization_id: string
          sex?: string | null
          updated_at?: string
          verification_provider?: string | null
          verification_provider_version?: string | null
        }
        Update: {
          birth_date?: string | null
          contact_id?: string
          cpf_registration_status?: string | null
          cpf_verification_status?: Database["public"]["Enums"]["cpf_verification_status"]
          cpf_verified_at?: string | null
          created_at?: string
          id?: string
          last_attempt_retryable?: boolean
          last_error_code?: string | null
          last_failure_class?: string | null
          last_provider_code?: string | null
          last_provider_http_status?: number | null
          last_provider_message?: string | null
          last_verification_attempt_at?: string | null
          mother_name?: string | null
          organization_id?: string
          sex?: string | null
          updated_at?: string
          verification_provider?: string | null
          verification_provider_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_identity_profiles_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_identity_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_ingress_failures: {
        Row: {
          attempt_count: number
          created_at: string
          external_id: string | null
          id: string
          last_error_code: string | null
          organization_id: string
          payload: NonNullable<Json>
          reason: string
          resolved_at: string | null
          resolved_by_user_id: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          external_id?: string | null
          id?: string
          last_error_code?: string | null
          organization_id: string
          payload?: NonNullable<Json>
          reason: string
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          source: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          external_id?: string | null
          id?: string
          last_error_code?: string | null
          organization_id?: string
          payload?: NonNullable<Json>
          reason?: string
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_ingress_failures_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_ingress_failures_resolved_by_user_id_fkey"
            columns: ["resolved_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_memories: {
        Row: {
          contact_id: string
          created_at: string | null
          facts: Json | null
          id: string
          name_asked: boolean | null
          name_confirmed: boolean | null
          name_confirmed_at: string | null
          next_action: string | null
          next_action_date: string | null
          objections: Json | null
          organization_id: string
          original_whatsapp_name: string | null
          preferences: Json | null
          qualification: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string | null
          facts?: Json | null
          id?: string
          name_asked?: boolean | null
          name_confirmed?: boolean | null
          name_confirmed_at?: string | null
          next_action?: string | null
          next_action_date?: string | null
          objections?: Json | null
          organization_id: string
          original_whatsapp_name?: string | null
          preferences?: Json | null
          qualification?: Json | null
          updated_at?: string | null
        }
        Update: {
          contact_id?: string
          created_at?: string | null
          facts?: Json | null
          id?: string
          name_asked?: boolean | null
          name_confirmed?: boolean | null
          name_confirmed_at?: string | null
          next_action?: string | null
          next_action_date?: string | null
          objections?: Json | null
          organization_id?: string
          original_whatsapp_name?: string | null
          preferences?: Json | null
          qualification?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_memories_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_memories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_name_review_queue: {
        Row: {
          contact_id: string
          created_at: string
          id: string
          organization_id: string
          reason: string
          resolved_at: string | null
          resolved_by_user_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          id?: string
          organization_id: string
          reason: string
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          status?: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          reason?: string
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_name_review_queue_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_name_review_queue_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_name_review_queue_resolved_by_user_id_fkey"
            columns: ["resolved_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          ad_referral_body: string | null
          ad_referral_captured_at: string | null
          ad_referral_ctwa_clid: string | null
          ad_referral_headline: string | null
          ad_referral_media_url: string | null
          ad_referral_source_id: string | null
          ad_referral_source_type: string | null
          ad_referral_source_url: string | null
          address_city: string | null
          address_complement: string | null
          address_country_code: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          ai_agent_id: string | null
          attribution_path: string[]
          avg_response_time_seconds: number | null
          client_ip_address: unknown
          client_user_agent: string | null
          company_id: string | null
          company_name: string | null
          cpf: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          do_not_contact: boolean | null
          email: string | null
          email_invalid_at: string | null
          email_invalid_reason: string | null
          engagement_score: number | null
          fbclid: string | null
          fbclid_captured_at: string | null
          first_name: string | null
          full_name: string
          gclid: string | null
          id: string
          is_sample: boolean | null
          landing_url: string | null
          last_name: string | null
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"] | null
          marketing_campaign_id: string | null
          meta_ad_id: string | null
          meta_adset_id: string | null
          meta_campaign_id: string | null
          meta_lead_id: string | null
          nationality: string | null
          organization_id: string
          owner_user_id: string | null
          phone: string | null
          phone_digits: string | null
          phone_normalized: string | null
          phone_verified: boolean
          phone_verified_at: string | null
          referrer_url: string | null
          rg: string | null
          rg_issuer: string | null
          search_email: string | null
          search_name: string | null
          source: string | null
          source_external_id: string | null
          updated_at: string | null
          updated_by: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          ad_referral_body?: string | null
          ad_referral_captured_at?: string | null
          ad_referral_ctwa_clid?: string | null
          ad_referral_headline?: string | null
          ad_referral_media_url?: string | null
          ad_referral_source_id?: string | null
          ad_referral_source_type?: string | null
          ad_referral_source_url?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_country_code?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          ai_agent_id?: string | null
          attribution_path?: string[]
          avg_response_time_seconds?: number | null
          client_ip_address?: unknown
          client_user_agent?: string | null
          company_id?: string | null
          company_name?: string | null
          cpf?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          do_not_contact?: boolean | null
          email?: string | null
          email_invalid_at?: string | null
          email_invalid_reason?: string | null
          engagement_score?: number | null
          fbclid?: string | null
          fbclid_captured_at?: string | null
          first_name?: string | null
          full_name: string
          gclid?: string | null
          id?: string
          is_sample?: boolean | null
          landing_url?: string | null
          last_name?: string | null
          lifecycle_stage?:
            | Database["public"]["Enums"]["lifecycle_stage"]
            | null
          marketing_campaign_id?: string | null
          meta_ad_id?: string | null
          meta_adset_id?: string | null
          meta_campaign_id?: string | null
          meta_lead_id?: string | null
          nationality?: string | null
          organization_id: string
          owner_user_id?: string | null
          phone?: string | null
          phone_digits?: never
          phone_normalized?: string | null
          phone_verified?: boolean
          phone_verified_at?: string | null
          referrer_url?: string | null
          rg?: string | null
          rg_issuer?: string | null
          search_email?: never
          search_name?: never
          source?: string | null
          source_external_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          ad_referral_body?: string | null
          ad_referral_captured_at?: string | null
          ad_referral_ctwa_clid?: string | null
          ad_referral_headline?: string | null
          ad_referral_media_url?: string | null
          ad_referral_source_id?: string | null
          ad_referral_source_type?: string | null
          ad_referral_source_url?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_country_code?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          ai_agent_id?: string | null
          attribution_path?: string[]
          avg_response_time_seconds?: number | null
          client_ip_address?: unknown
          client_user_agent?: string | null
          company_id?: string | null
          company_name?: string | null
          cpf?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          do_not_contact?: boolean | null
          email?: string | null
          email_invalid_at?: string | null
          email_invalid_reason?: string | null
          engagement_score?: number | null
          fbclid?: string | null
          fbclid_captured_at?: string | null
          first_name?: string | null
          full_name?: string
          gclid?: string | null
          id?: string
          is_sample?: boolean | null
          landing_url?: string | null
          last_name?: string | null
          lifecycle_stage?:
            | Database["public"]["Enums"]["lifecycle_stage"]
            | null
          marketing_campaign_id?: string | null
          meta_ad_id?: string | null
          meta_adset_id?: string | null
          meta_campaign_id?: string | null
          meta_lead_id?: string | null
          nationality?: string | null
          organization_id?: string
          owner_user_id?: string | null
          phone?: string | null
          phone_digits?: never
          phone_normalized?: string | null
          phone_verified?: boolean
          phone_verified_at?: string | null
          referrer_url?: string | null
          rg?: string | null
          rg_issuer?: string | null
          search_email?: never
          search_name?: never
          source?: string | null
          source_external_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_ai_agent_id_fkey"
            columns: ["ai_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "contacts_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts_merge_log: {
        Row: {
          id: string
          keeper_email_before: string | null
          keeper_full_name_before: string | null
          keeper_id: string
          keeper_phone_before: string | null
          loser_email: string | null
          loser_full_name: string | null
          loser_id: string
          loser_phone_before: string | null
          merged_at: string
          organization_id: string
          phone_canonical: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          keeper_email_before?: string | null
          keeper_full_name_before?: string | null
          keeper_id: string
          keeper_phone_before?: string | null
          loser_email?: string | null
          loser_full_name?: string | null
          loser_id: string
          loser_phone_before?: string | null
          merged_at?: string
          organization_id: string
          phone_canonical: string
        }
        Update: {
          id?: string
          keeper_email_before?: string | null
          keeper_full_name_before?: string | null
          keeper_id?: string
          keeper_phone_before?: string | null
          loser_email?: string | null
          loser_full_name?: string | null
          loser_id?: string
          loser_phone_before?: string | null
          merged_at?: string
          organization_id?: string
          phone_canonical?: string
        }
        Relationships: []
      }
      conversation_analyses: {
        Row: {
          analysis: Json | null
          analysis_version: string
          audio_count: number
          closed_at: string | null
          completion_tokens: number | null
          contact_id: string | null
          cost_usd: number | null
          created_at: string
          error: string | null
          id: string
          lead_message_count: number
          message_count: number
          model: string
          opened_at: string | null
          opportunity_id: string
          organization_id: string
          outcome: string
          owner_user_id: string | null
          prompt_tokens: number | null
          run_id: string
          stage_before_close: string | null
          status: string
          team_message_count: number
          transcript_chars: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          analysis_version: string
          audio_count?: number
          closed_at?: string | null
          completion_tokens?: number | null
          contact_id?: string | null
          cost_usd?: number | null
          created_at?: string
          error?: string | null
          id?: string
          lead_message_count?: number
          message_count?: number
          model: string
          opened_at?: string | null
          opportunity_id: string
          organization_id: string
          outcome: string
          owner_user_id?: string | null
          prompt_tokens?: number | null
          run_id: string
          stage_before_close?: string | null
          status?: string
          team_message_count?: number
          transcript_chars?: number
          updated_at?: string
        }
        Update: {
          analysis?: Json | null
          analysis_version?: string
          audio_count?: number
          closed_at?: string | null
          completion_tokens?: number | null
          contact_id?: string | null
          cost_usd?: number | null
          created_at?: string
          error?: string | null
          id?: string
          lead_message_count?: number
          message_count?: number
          model?: string
          opened_at?: string | null
          opportunity_id?: string
          organization_id?: string
          outcome?: string
          owner_user_id?: string | null
          prompt_tokens?: number | null
          run_id?: string
          stage_before_close?: string | null
          status?: string
          team_message_count?: number
          transcript_chars?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_analyses_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_analyses_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "conversation_analyses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_analyses_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "conversation_analysis_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_analysis_runs: {
        Row: {
          analysis_version: string
          budget_usd: number
          completion_tokens: number | null
          cost_usd: number | null
          counts: Json | null
          created_at: string
          created_by: string | null
          error: string | null
          estimated_cost_usd: number | null
          finished_at: string | null
          id: string
          kind: string
          model: string
          organization_id: string
          params: NonNullable<Json>
          parent_run_id: string | null
          prompt_tokens: number | null
          provider: string
          provider_batch_id: string | null
          result: Json | null
          status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis_version: string
          budget_usd: number
          completion_tokens?: number | null
          cost_usd?: number | null
          counts?: Json | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          estimated_cost_usd?: number | null
          finished_at?: string | null
          id?: string
          kind: string
          model: string
          organization_id: string
          params?: NonNullable<Json>
          parent_run_id?: string | null
          prompt_tokens?: number | null
          provider?: string
          provider_batch_id?: string | null
          result?: Json | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          analysis_version?: string
          budget_usd?: number
          completion_tokens?: number | null
          cost_usd?: number | null
          counts?: Json | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          estimated_cost_usd?: number | null
          finished_at?: string | null
          id?: string
          kind?: string
          model?: string
          organization_id?: string
          params?: NonNullable<Json>
          parent_run_id?: string | null
          prompt_tokens?: number | null
          provider?: string
          provider_batch_id?: string | null
          result?: Json | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_analysis_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_analysis_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_analysis_runs_parent_run_id_fkey"
            columns: ["parent_run_id"]
            isOneToOne: false
            referencedRelation: "conversation_analysis_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          discount_applied: number
          id: string
          organization_id: string
          redeemed_at: string | null
          redeemed_by_admin_id: string | null
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          discount_applied: number
          id?: string
          organization_id: string
          redeemed_at?: string | null
          redeemed_by_admin_id?: string | null
          subscription_id: string
        }
        Update: {
          coupon_id?: string
          discount_applied?: number
          id?: string
          organization_id?: string
          redeemed_at?: string | null
          redeemed_by_admin_id?: string | null
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_redeemed_by_admin_id_fkey"
            columns: ["redeemed_by_admin_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          applicable_plans: string[] | null
          code: string
          created_at: string | null
          created_by_admin_id: string | null
          current_uses: number | null
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean | null
          max_uses: number | null
          updated_at: string | null
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          applicable_plans?: string[] | null
          code: string
          created_at?: string | null
          created_by_admin_id?: string | null
          current_uses?: number | null
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          applicable_plans?: string[] | null
          code?: string
          created_at?: string | null
          created_by_admin_id?: string | null
          current_uses?: number | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_created_by_admin_id_fkey"
            columns: ["created_by_admin_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_round_robin_members: {
        Row: {
          active: boolean
          created_at: string
          last_assigned_at: string | null
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          last_assigned_at?: string | null
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          last_assigned_at?: string | null
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cs_round_robin_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cs_round_robin_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_routing_errors: {
        Row: {
          created_at: string
          error: string | null
          id: string
          organization_id: string | null
          stage: string
          thread_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          organization_id?: string | null
          stage: string
          thread_id?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          organization_id?: string | null
          stage?: string
          thread_id?: string | null
        }
        Relationships: []
      }
      custom_field_definitions: {
        Row: {
          created_at: string | null
          field_type: string
          id: string
          is_required: boolean | null
          label: string
          module: string
          name: string
          options: Json | null
          order_index: number
          organization_id: string
          source_external_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          field_type: string
          id?: string
          is_required?: boolean | null
          label: string
          module: string
          name: string
          options?: Json | null
          order_index?: number
          organization_id: string
          source_external_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          field_type?: string
          id?: string
          is_required?: boolean | null
          label?: string
          module?: string
          name?: string
          options?: Json | null
          order_index?: number
          organization_id?: string
          source_external_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_field_definitions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_field_values: {
        Row: {
          created_at: string | null
          field_definition_id: string
          id: string
          module: string
          organization_id: string
          record_id: string
          updated_at: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          field_definition_id: string
          id?: string
          module: string
          organization_id: string
          record_id: string
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          created_at?: string | null
          field_definition_id?: string
          id?: string
          module?: string
          organization_id?: string
          record_id?: string
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_field_values_field_definition_id_fkey"
            columns: ["field_definition_id"]
            isOneToOne: false
            referencedRelation: "custom_field_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_field_values_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      document_types: {
        Row: {
          cardinality: string
          category_code: string | null
          code: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          has_two_sides: boolean
          id: string
          is_active: boolean
          is_required: boolean
          is_syncable: boolean
          name: string
          organization_id: string | null
          owner_type: string
          reference_kind: string
          scans_cnpj: boolean
          sort_order: number
          updated_at: string
          updated_by: string | null
          validity_days: number | null
          validity_mode: string
        }
        ComputedFields: never
        Insert: {
          cardinality?: string
          category_code?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          has_two_sides?: boolean
          id?: string
          is_active?: boolean
          is_required?: boolean
          is_syncable?: boolean
          name: string
          organization_id?: string | null
          owner_type?: string
          reference_kind?: string
          scans_cnpj?: boolean
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          validity_days?: number | null
          validity_mode?: string
        }
        Update: {
          cardinality?: string
          category_code?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          has_two_sides?: boolean
          id?: string
          is_active?: boolean
          is_required?: boolean
          is_syncable?: boolean
          name?: string
          organization_id?: string | null
          owner_type?: string
          reference_kind?: string
          scans_cnpj?: boolean
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          validity_days?: number | null
          validity_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      documentation: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_public: boolean | null
          module: string
          status: string | null
          title: string
          updated_at: string | null
          updated_by_admin_id: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          module: string
          status?: string | null
          title: string
          updated_at?: string | null
          updated_by_admin_id?: string | null
          version?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          module?: string
          status?: string | null
          title?: string
          updated_at?: string | null
          updated_by_admin_id?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentation_updated_by_admin_id_fkey"
            columns: ["updated_by_admin_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          both_sides_in_file: boolean
          bucket: string
          content_hash: string | null
          created_at: string | null
          deleted_at: string | null
          display_name: string | null
          document_type_id: string | null
          entity_id: string
          entity_type: string
          expires_at: string | null
          external_ref: string | null
          external_source: string | null
          file_name: string
          id: string
          is_current: boolean | null
          is_incomplete: boolean
          is_sample: boolean | null
          is_single: boolean
          mime_type: string | null
          organization_id: string
          original_file_name: string | null
          reference_date: string | null
          reference_end_date: string | null
          reference_month: string | null
          root_document_id: string | null
          size_bytes: number | null
          storage_path: string
          superseded_at: string | null
          superseded_by_id: string | null
          uploaded_by_user_id: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          both_sides_in_file?: boolean
          bucket?: string
          content_hash?: string | null
          created_at?: string | null
          deleted_at?: string | null
          display_name?: string | null
          document_type_id?: string | null
          entity_id: string
          entity_type: string
          expires_at?: string | null
          external_ref?: string | null
          external_source?: string | null
          file_name: string
          id?: string
          is_current?: never
          is_incomplete?: boolean
          is_sample?: boolean | null
          is_single?: boolean
          mime_type?: string | null
          organization_id: string
          original_file_name?: string | null
          reference_date?: string | null
          reference_end_date?: string | null
          reference_month?: string | null
          root_document_id?: string | null
          size_bytes?: number | null
          storage_path: string
          superseded_at?: string | null
          superseded_by_id?: string | null
          uploaded_by_user_id?: string | null
          version?: number
        }
        Update: {
          both_sides_in_file?: boolean
          bucket?: string
          content_hash?: string | null
          created_at?: string | null
          deleted_at?: string | null
          display_name?: string | null
          document_type_id?: string | null
          entity_id?: string
          entity_type?: string
          expires_at?: string | null
          external_ref?: string | null
          external_source?: string | null
          file_name?: string
          id?: string
          is_current?: never
          is_incomplete?: boolean
          is_sample?: boolean | null
          is_single?: boolean
          mime_type?: string | null
          organization_id?: string
          original_file_name?: string | null
          reference_date?: string | null
          reference_end_date?: string | null
          reference_month?: string | null
          root_document_id?: string | null
          size_bytes?: number | null
          storage_path?: string
          superseded_at?: string | null
          superseded_by_id?: string | null
          uploaded_by_user_id?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_uploaded_by_user_id_fkey"
            columns: ["uploaded_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["attachment_id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "documents_current"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["attachment_id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "documents_current"
            referencedColumns: ["id"]
          },
        ]
      }
      email_inbound: {
        Row: {
          contact_id: string | null
          created_at: string
          forwarded: boolean
          from_email: string | null
          id: string
          organization_id: string
          provider_email_id: string
          subject: string | null
          text_excerpt: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          forwarded?: boolean
          from_email?: string | null
          id?: string
          organization_id: string
          provider_email_id: string
          subject?: string | null
          text_excerpt?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          forwarded?: boolean
          from_email?: string | null
          id?: string
          organization_id?: string
          provider_email_id?: string
          subject?: string | null
          text_excerpt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_inbound_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_inbound_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_messages: {
        Row: {
          bounced_at: string | null
          cadence_send_id: string | null
          clicked_at: string | null
          complained_at: string | null
          contact_id: string | null
          created_at: string
          delivered_at: string | null
          error: string | null
          id: string
          is_marketing: boolean
          opened_at: string | null
          opportunity_id: string | null
          organization_id: string
          provider_message_id: string | null
          sent_at: string | null
          status: string
          subject: string
          template_id: string | null
          to_email: string
          unsubscribe_token: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          bounced_at?: string | null
          cadence_send_id?: string | null
          clicked_at?: string | null
          complained_at?: string | null
          contact_id?: string | null
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          id?: string
          is_marketing?: boolean
          opened_at?: string | null
          opportunity_id?: string | null
          organization_id: string
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          template_id?: string | null
          to_email: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
        }
        Update: {
          bounced_at?: string | null
          cadence_send_id?: string | null
          clicked_at?: string | null
          complained_at?: string | null
          contact_id?: string | null
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          id?: string
          is_marketing?: boolean
          opened_at?: string | null
          opportunity_id?: string | null
          organization_id?: string
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          template_id?: string | null
          to_email?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_messages_cadence_send_id_fkey"
            columns: ["cadence_send_id"]
            isOneToOne: false
            referencedRelation: "cadence_sends"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_messages_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_messages_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "email_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_oauth_states: {
        Row: {
          code_verifier: string
          created_at: string
          expires_at: string
          organization_id: string
          return_path: string | null
          state: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code_verifier: string
          created_at?: string
          expires_at?: string
          organization_id: string
          return_path?: string | null
          state: string
          user_id?: string | null
        }
        Update: {
          code_verifier?: string
          created_at?: string
          expires_at?: string
          organization_id?: string
          return_path?: string | null
          state?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_oauth_states_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          html: string | null
          html_source: string | null
          id: string
          is_marketing: boolean
          name: string
          organization_id: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          html?: string | null
          html_source?: string | null
          id?: string
          is_marketing?: boolean
          name: string
          organization_id: string
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          html?: string | null
          html_source?: string | null
          id?: string
          is_marketing?: boolean
          name?: string
          organization_id?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      escalation_targets: {
        Row: {
          category_id: string | null
          created_at: string
          escalate_after_minutes: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          priority: string | null
          target_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          escalate_after_minutes?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          priority?: string | null
          target_user_id?: string | null
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          escalate_after_minutes?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          priority?: string | null
          target_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escalation_targets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "support_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escalation_targets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escalation_targets_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      evolution_instances: {
        Row: {
          created_at: string
          endpoint_id: string | null
          id: string
          instance_id_remote: string | null
          instance_name: string
          integration: string
          last_known_state: string | null
          last_qr_expires_at: string | null
          last_state_checked_at: string | null
          organization_id: string
          owner_jid: string | null
          owner_number_digits: string | null
          provisioning_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint_id?: string | null
          id?: string
          instance_id_remote?: string | null
          instance_name: string
          integration?: string
          last_known_state?: string | null
          last_qr_expires_at?: string | null
          last_state_checked_at?: string | null
          organization_id: string
          owner_jid?: string | null
          owner_number_digits?: string | null
          provisioning_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          endpoint_id?: string | null
          id?: string
          instance_id_remote?: string | null
          instance_name?: string
          integration?: string
          last_known_state?: string | null
          last_qr_expires_at?: string | null
          last_state_checked_at?: string | null
          organization_id?: string
          owner_jid?: string | null
          owner_number_digits?: string | null
          provisioning_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evolution_instances_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: true
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evolution_instances_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      external_mappings: {
        Row: {
          created_at: string
          entity_type: string
          external_id: string
          external_metadata: NonNullable<Json>
          id: string
          integration_slug: string
          internal_id: string
          last_synced_at: string | null
          organization_id: string
          sync_error: string | null
          sync_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_type: string
          external_id: string
          external_metadata?: NonNullable<Json>
          id?: string
          integration_slug: string
          internal_id: string
          last_synced_at?: string | null
          organization_id: string
          sync_error?: string | null
          sync_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_type?: string
          external_id?: string
          external_metadata?: NonNullable<Json>
          id?: string
          integration_slug?: string
          internal_id?: string
          last_synced_at?: string | null
          organization_id?: string
          sync_error?: string | null
          sync_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_mappings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_enabled: boolean | null
          name: string
          organization_ids: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_enabled?: boolean | null
          name: string
          organization_ids?: string[] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_enabled?: boolean | null
          name?: string
          organization_ids?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      fx_rates: {
        Row: {
          currency: string
          fetched_at: string
          rate_brl: number
          rate_date: string
          source: string
        }
        ComputedFields: never
        Insert: {
          currency: string
          fetched_at?: string
          rate_brl: number
          rate_date: string
          source?: string
        }
        Update: {
          currency?: string
          fetched_at?: string
          rate_brl?: number
          rate_date?: string
          source?: string
        }
        Relationships: []
      }
      impersonation_sessions: {
        Row: {
          admin_user_id: string | null
          created_at: string | null
          duration_seconds: number | null
          ended_at: string | null
          id: string
          notes: string | null
          organization_id: string | null
          started_at: string
          status: string | null
          target_user_email: string
          target_user_id: string
          target_user_name: string | null
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string | null
          started_at?: string
          status?: string | null
          target_user_email: string
          target_user_id: string
          target_user_name?: string | null
        }
        Update: {
          admin_user_id?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string | null
          started_at?: string
          status?: string | null
          target_user_email?: string
          target_user_id?: string
          target_user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "impersonation_sessions_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "impersonation_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      import_logs: {
        Row: {
          completed_at: string | null
          config: Json | null
          created_at: string | null
          created_by_user_id: string | null
          current_batch: number | null
          cursor_state: Json | null
          error_count: number | null
          errors: Json | null
          id: string
          imported_activity_ids: string[] | null
          imported_companies: number | null
          imported_company_ids: string[] | null
          imported_contact_ids: string[] | null
          imported_contacts: number | null
          imported_custom_fields: number | null
          imported_events: number | null
          imported_notes: number | null
          imported_opportunities: number | null
          imported_opportunity_ids: string[] | null
          imported_task_ids: string[] | null
          imported_tasks: number | null
          integration_slug: string
          last_processed_item: string | null
          organization_id: string
          progress_percent: number | null
          rollback_available: boolean | null
          rollback_executed_at: string | null
          skipped_contacts: number | null
          skipped_opportunities: number | null
          started_at: string | null
          status: string | null
          total_batches: number | null
          total_companies: number | null
          total_contacts: number | null
          total_custom_fields: number | null
          total_events: number | null
          total_notes: number | null
          total_opportunities: number | null
          total_tasks: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          config?: Json | null
          created_at?: string | null
          created_by_user_id?: string | null
          current_batch?: number | null
          cursor_state?: Json | null
          error_count?: number | null
          errors?: Json | null
          id?: string
          imported_activity_ids?: string[] | null
          imported_companies?: number | null
          imported_company_ids?: string[] | null
          imported_contact_ids?: string[] | null
          imported_contacts?: number | null
          imported_custom_fields?: number | null
          imported_events?: number | null
          imported_notes?: number | null
          imported_opportunities?: number | null
          imported_opportunity_ids?: string[] | null
          imported_task_ids?: string[] | null
          imported_tasks?: number | null
          integration_slug: string
          last_processed_item?: string | null
          organization_id: string
          progress_percent?: number | null
          rollback_available?: boolean | null
          rollback_executed_at?: string | null
          skipped_contacts?: number | null
          skipped_opportunities?: number | null
          started_at?: string | null
          status?: string | null
          total_batches?: number | null
          total_companies?: number | null
          total_contacts?: number | null
          total_custom_fields?: number | null
          total_events?: number | null
          total_notes?: number | null
          total_opportunities?: number | null
          total_tasks?: number | null
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          config?: Json | null
          created_at?: string | null
          created_by_user_id?: string | null
          current_batch?: number | null
          cursor_state?: Json | null
          error_count?: number | null
          errors?: Json | null
          id?: string
          imported_activity_ids?: string[] | null
          imported_companies?: number | null
          imported_company_ids?: string[] | null
          imported_contact_ids?: string[] | null
          imported_contacts?: number | null
          imported_custom_fields?: number | null
          imported_events?: number | null
          imported_notes?: number | null
          imported_opportunities?: number | null
          imported_opportunity_ids?: string[] | null
          imported_task_ids?: string[] | null
          imported_tasks?: number | null
          integration_slug?: string
          last_processed_item?: string | null
          organization_id?: string
          progress_percent?: number | null
          rollback_available?: boolean | null
          rollback_executed_at?: string | null
          skipped_contacts?: number | null
          skipped_opportunities?: number | null
          started_at?: string | null
          status?: string | null
          total_batches?: number | null
          total_companies?: number | null
          total_contacts?: number | null
          total_custom_fields?: number | null
          total_events?: number | null
          total_notes?: number | null
          total_opportunities?: number | null
          total_tasks?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "import_logs_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_audit_logs: {
        Row: {
          action: string
          actor: string
          created_at: string
          details: NonNullable<Json>
          event_id: string | null
          id: string
          integration_slug: string | null
          job_id: string | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          created_at?: string
          details?: NonNullable<Json>
          event_id?: string | null
          id?: string
          integration_slug?: string | null
          job_id?: string | null
          organization_id: string
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          details?: NonNullable<Json>
          event_id?: string | null
          id?: string
          integration_slug?: string | null
          job_id?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_audit_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "integration_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_audit_logs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "integration_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_events: {
        Row: {
          aggregate_id: string
          aggregate_type: string
          event_type: string
          id: string
          idempotency_key: string
          occurred_at: string
          organization_id: string
          payload: NonNullable<Json>
          published_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          aggregate_id: string
          aggregate_type: string
          event_type: string
          id?: string
          idempotency_key: string
          occurred_at?: string
          organization_id: string
          payload: NonNullable<Json>
          published_at?: string | null
          status?: string
        }
        Update: {
          aggregate_id?: string
          aggregate_type?: string
          event_type?: string
          id?: string
          idempotency_key?: string
          occurred_at?: string
          organization_id?: string
          payload?: NonNullable<Json>
          published_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_feature_flags: {
        Row: {
          created_at: string
          enabled: boolean
          flag_key: string
          id: string
          metadata: Json | null
          organization_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          flag_key: string
          id?: string
          metadata?: Json | null
          organization_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          flag_key?: string
          id?: string
          metadata?: Json | null
          organization_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      integration_inbound_dead_letter_archive: {
        Row: {
          archived_at: string
          archived_by: string | null
          dead_letter_reason: string | null
          event_type: string | null
          id: string
          inbound_event_id: string
          integration_slug: string
          organization_id: string | null
          raw_headers: Json | null
          raw_payload: Json | null
          retry_count: number | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          archived_by?: string | null
          dead_letter_reason?: string | null
          event_type?: string | null
          id?: string
          inbound_event_id: string
          integration_slug: string
          organization_id?: string | null
          raw_headers?: Json | null
          raw_payload?: Json | null
          retry_count?: number | null
        }
        Update: {
          archived_at?: string
          archived_by?: string | null
          dead_letter_reason?: string | null
          event_type?: string | null
          id?: string
          inbound_event_id?: string
          integration_slug?: string
          organization_id?: string | null
          raw_headers?: Json | null
          raw_payload?: Json | null
          retry_count?: number | null
        }
        Relationships: []
      }
      integration_inbound_dry_run_log: {
        Row: {
          created_at: string
          diff_summary: Json | null
          event_version: number | null
          handler_key: string | null
          id: string
          inbound_event_id: string
          integration_slug: string
          intended_actions: NonNullable<Json>
          legacy_actual: Json | null
          outcome: string
          trace_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          diff_summary?: Json | null
          event_version?: number | null
          handler_key?: string | null
          id?: string
          inbound_event_id: string
          integration_slug: string
          intended_actions: NonNullable<Json>
          legacy_actual?: Json | null
          outcome: string
          trace_id?: string | null
        }
        Update: {
          created_at?: string
          diff_summary?: Json | null
          event_version?: number | null
          handler_key?: string | null
          id?: string
          inbound_event_id?: string
          integration_slug?: string
          intended_actions?: NonNullable<Json>
          legacy_actual?: Json | null
          outcome?: string
          trace_id?: string | null
        }
        Relationships: []
      }
      integration_inbound_event_claims: {
        Row: {
          claimed_at: string
          claimed_by: string | null
          expires_at: string
          handler_key: string
          inbound_event_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          claimed_by?: string | null
          expires_at?: string
          handler_key: string
          inbound_event_id: string
        }
        Update: {
          claimed_at?: string
          claimed_by?: string | null
          expires_at?: string
          handler_key?: string
          inbound_event_id?: string
        }
        Relationships: []
      }
      integration_inbound_events: {
        Row: {
          aggregate_id: string | null
          aggregate_type: string | null
          claimed_at: string | null
          claimed_by: string | null
          correlation_id: string | null
          dead_letter_reason: string | null
          error_classification: string | null
          event_version: number
          expires_at: string
          external_id: string | null
          handler_key: string | null
          headers: Json | null
          http_method: string | null
          id: string
          idempotency_key: string | null
          integration_slug: string
          last_attempt_at: string | null
          max_attempts: number
          next_run_at: string | null
          organization_id: string | null
          parse_attempts: number
          parser_function: string | null
          parser_version: number | null
          process_error: string | null
          process_status: string
          processed_at: string | null
          raw_headers: Json | null
          raw_payload: NonNullable<Json>
          received_at: string
          replay_count: number
          request_path: string | null
          resulting_contact_id: string | null
          resulting_message_id: string | null
          resulting_opportunity_id: string | null
          retry_count: number
          sequence_number: number | null
          shadow_mode: boolean
          signature_algo: string | null
          signature_valid: boolean | null
          source_event: string
          source_ip: unknown
          trace_id: string | null
        }
        ComputedFields: never
        Insert: {
          aggregate_id?: string | null
          aggregate_type?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          correlation_id?: string | null
          dead_letter_reason?: string | null
          error_classification?: string | null
          event_version?: number
          expires_at?: string
          external_id?: string | null
          handler_key?: string | null
          headers?: Json | null
          http_method?: string | null
          id?: string
          idempotency_key?: string | null
          integration_slug: string
          last_attempt_at?: string | null
          max_attempts?: number
          next_run_at?: string | null
          organization_id?: string | null
          parse_attempts?: number
          parser_function?: string | null
          parser_version?: number | null
          process_error?: string | null
          process_status?: string
          processed_at?: string | null
          raw_headers?: Json | null
          raw_payload: NonNullable<Json>
          received_at?: string
          replay_count?: number
          request_path?: string | null
          resulting_contact_id?: string | null
          resulting_message_id?: string | null
          resulting_opportunity_id?: string | null
          retry_count?: number
          sequence_number?: number | null
          shadow_mode?: boolean
          signature_algo?: string | null
          signature_valid?: boolean | null
          source_event: string
          source_ip?: unknown
          trace_id?: string | null
        }
        Update: {
          aggregate_id?: string | null
          aggregate_type?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          correlation_id?: string | null
          dead_letter_reason?: string | null
          error_classification?: string | null
          event_version?: number
          expires_at?: string
          external_id?: string | null
          handler_key?: string | null
          headers?: Json | null
          http_method?: string | null
          id?: string
          idempotency_key?: string | null
          integration_slug?: string
          last_attempt_at?: string | null
          max_attempts?: number
          next_run_at?: string | null
          organization_id?: string | null
          parse_attempts?: number
          parser_function?: string | null
          parser_version?: number | null
          process_error?: string | null
          process_status?: string
          processed_at?: string | null
          raw_headers?: Json | null
          raw_payload?: NonNullable<Json>
          received_at?: string
          replay_count?: number
          request_path?: string | null
          resulting_contact_id?: string | null
          resulting_message_id?: string | null
          resulting_opportunity_id?: string | null
          retry_count?: number
          sequence_number?: number | null
          shadow_mode?: boolean
          signature_algo?: string | null
          signature_valid?: boolean | null
          source_event?: string
          source_ip?: unknown
          trace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integration_inbound_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_inbound_events_resulting_contact_id_fkey"
            columns: ["resulting_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_inbound_events_resulting_message_id_fkey"
            columns: ["resulting_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_inbound_events_resulting_opportunity_id_fkey"
            columns: ["resulting_opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_inbound_events_resulting_opportunity_id_fkey"
            columns: ["resulting_opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
        ]
      }
      integration_inbound_handlers: {
        Row: {
          created_at: string
          description: string | null
          event_type: string
          event_version: number
          handler_key: string
          id: string
          integration_slug: string
          is_active: boolean
          max_attempts: number
          requires_ordering: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          event_type: string
          event_version?: number
          handler_key: string
          id?: string
          integration_slug: string
          is_active?: boolean
          max_attempts?: number
          requires_ordering?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          event_type?: string
          event_version?: number
          handler_key?: string
          id?: string
          integration_slug?: string
          is_active?: boolean
          max_attempts?: number
          requires_ordering?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      integration_inbound_ingest_errors: {
        Row: {
          created_at: string
          error_code: string | null
          error_message: string | null
          event_type: string | null
          external_id: string | null
          id: string
          integration_slug: string
          organization_id: string | null
          trace_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          event_type?: string | null
          external_id?: string | null
          id?: string
          integration_slug: string
          organization_id?: string | null
          trace_id?: string | null
        }
        Update: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          event_type?: string | null
          external_id?: string | null
          id?: string
          integration_slug?: string
          organization_id?: string | null
          trace_id?: string | null
        }
        Relationships: []
      }
      integration_jobs: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          event_id: string
          external_response: Json | null
          id: string
          idempotency_key: string
          integration_slug: string
          last_error: string | null
          last_error_at: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          payload: NonNullable<Json>
          started_at: string | null
          status: string
          subscription_id: string
          target_action: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          event_id: string
          external_response?: Json | null
          id?: string
          idempotency_key: string
          integration_slug: string
          last_error?: string | null
          last_error_at?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id: string
          payload: NonNullable<Json>
          started_at?: string | null
          status?: string
          subscription_id: string
          target_action: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          event_id?: string
          external_response?: Json | null
          id?: string
          idempotency_key?: string
          integration_slug?: string
          last_error?: string | null
          last_error_at?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id?: string
          payload?: NonNullable<Json>
          started_at?: string | null
          status?: string
          subscription_id?: string
          target_action?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_jobs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "integration_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "integration_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_subscriptions: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          event_type: string
          id: string
          integration_slug: string
          is_active: boolean
          organization_id: string
          paused_until: string | null
          target_action: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          event_type: string
          id?: string
          integration_slug: string
          is_active?: boolean
          organization_id: string
          paused_until?: string | null
          target_action: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          event_type?: string
          id?: string
          integration_slug?: string
          is_active?: boolean
          organization_id?: string
          paused_until?: string | null
          target_action?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          config: Json | null
          created_at: string | null
          id: string
          organization_id: string
          provider: string
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          created_at?: string | null
          id?: string
          organization_id: string
          provider: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          config?: Json | null
          created_at?: string | null
          id?: string
          organization_id?: string
          provider?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_backfill_runs: {
        Row: {
          created_at: string
          created_by: string | null
          cursor_ts: string
          enqueued_audio: number
          enqueued_text: number
          from_ts: string
          id: string
          last_error: string | null
          max_cost_usd: number
          mode: string
          organization_id: string
          slice_hours: number
          status: string
          to_ts: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          cursor_ts: string
          enqueued_audio?: number
          enqueued_text?: number
          from_ts: string
          id?: string
          last_error?: string | null
          max_cost_usd?: number
          mode?: string
          organization_id: string
          slice_hours?: number
          status?: string
          to_ts: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          cursor_ts?: string
          enqueued_audio?: number
          enqueued_text?: number
          from_ts?: string
          id?: string
          last_error?: string | null
          max_cost_usd?: number
          mode?: string
          organization_id?: string
          slice_hours?: number
          status?: string
          to_ts?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_backfill_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_jobs: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          external_response: Json | null
          id: string
          idempotency_key: string
          last_error: string | null
          last_error_at: string | null
          last_reclaim_at: string | null
          last_reclaim_reason: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          payload: NonNullable<Json>
          reclaim_count: number
          started_at: string | null
          status: string
          target_action: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          external_response?: Json | null
          id?: string
          idempotency_key: string
          last_error?: string | null
          last_error_at?: string | null
          last_reclaim_at?: string | null
          last_reclaim_reason?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id: string
          payload?: NonNullable<Json>
          reclaim_count?: number
          started_at?: string | null
          status?: string
          target_action: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          external_response?: Json | null
          id?: string
          idempotency_key?: string
          last_error?: string | null
          last_error_at?: string | null
          last_reclaim_at?: string | null
          last_reclaim_reason?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id?: string
          payload?: NonNullable<Json>
          reclaim_count?: number
          started_at?: string | null
          status?: string
          target_action?: string
        }
        Relationships: []
      }
      intelligence_settings: {
        Row: {
          analysis_profile: Json | null
          behavior: NonNullable<Json>
          capture: NonNullable<Json>
          created_at: string
          organization_id: string
          privacy: NonNullable<Json>
          transcription: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          analysis_profile?: Json | null
          behavior?: NonNullable<Json>
          capture?: NonNullable<Json>
          created_at?: string
          organization_id: string
          privacy?: NonNullable<Json>
          transcription?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          analysis_profile?: Json | null
          behavior?: NonNullable<Json>
          capture?: NonNullable<Json>
          created_at?: string
          organization_id?: string
          privacy?: NonNullable<Json>
          transcription?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_settings_audit: {
        Row: {
          after: Json | null
          before: Json | null
          changed_by: string | null
          created_at: string
          id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          after?: Json | null
          before?: Json | null
          changed_by?: string | null
          created_at?: string
          id?: string
          organization_id: string
        }
        Update: {
          after?: Json | null
          before?: Json | null
          changed_by?: string | null
          created_at?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_settings_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_worker_leases: {
        Row: {
          acquired_at: string
          expires_at: string
          holder: string
          name: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          expires_at: string
          holder: string
          name: string
        }
        Update: {
          acquired_at?: string
          expires_at?: string
          holder?: string
          name?: string
        }
        Relationships: []
      }
      intelligence_worker_runs: {
        Row: {
          circuit_breaker_reason: string | null
          circuit_breaker_tripped: boolean
          claimed: number
          created_at: string
          deferred: number
          duration_ms: number
          effective_concurrency: number | null
          final_concurrency: number
          finished_at: string
          http_429: number
          http_5xx: number
          id: string
          jobs_per_min: number
          latency_avg_ms: number
          latency_p95_ms: number
          max_batches: number | null
          network_error: number
          no_handler: number
          overlap_prevented: boolean
          permanent: number
          platform_rate_limit: number
          processed: number
          retryable: number
          runtime_ms: number | null
          started_at: string
          status: string
          success: number
        }
        ComputedFields: never
        Insert: {
          circuit_breaker_reason?: string | null
          circuit_breaker_tripped?: boolean
          claimed?: number
          created_at?: string
          deferred?: number
          duration_ms: number
          effective_concurrency?: number | null
          final_concurrency?: number
          finished_at: string
          http_429?: number
          http_5xx?: number
          id?: string
          jobs_per_min?: number
          latency_avg_ms?: number
          latency_p95_ms?: number
          max_batches?: number | null
          network_error?: number
          no_handler?: number
          overlap_prevented?: boolean
          permanent?: number
          platform_rate_limit?: number
          processed?: number
          retryable?: number
          runtime_ms?: number | null
          started_at: string
          status?: string
          success?: number
        }
        Update: {
          circuit_breaker_reason?: string | null
          circuit_breaker_tripped?: boolean
          claimed?: number
          created_at?: string
          deferred?: number
          duration_ms?: number
          effective_concurrency?: number | null
          final_concurrency?: number
          finished_at?: string
          http_429?: number
          http_5xx?: number
          id?: string
          jobs_per_min?: number
          latency_avg_ms?: number
          latency_p95_ms?: number
          max_batches?: number | null
          network_error?: number
          no_handler?: number
          overlap_prevented?: boolean
          permanent?: number
          platform_rate_limit?: number
          processed?: number
          retryable?: number
          runtime_ms?: number | null
          started_at?: string
          status?: string
          success?: number
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          email: string
          id: string
          invited_by_user_id: string
          organization_id: string
          permission_profile_id: string | null
          status: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          email: string
          id?: string
          invited_by_user_id: string
          organization_id: string
          permission_profile_id?: string | null
          status?: string | null
          token: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          email?: string
          id?: string
          invited_by_user_id?: string
          organization_id?: string
          permission_profile_id?: string | null
          status?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_user_id_fkey"
            columns: ["invited_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_permission_profile_id_fkey"
            columns: ["permission_profile_id"]
            isOneToOne: false
            referencedRelation: "permission_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journey_stage_history: {
        Row: {
          changed_by_user_id: string | null
          created_at: string
          from_stage_id: string | null
          id: string
          occurred_at: string
          opportunity_id: string
          organization_id: string
          source: string
          source_event_id: string | null
          to_stage_id: string | null
        }
        ComputedFields: never
        Insert: {
          changed_by_user_id?: string | null
          created_at?: string
          from_stage_id?: string | null
          id?: string
          occurred_at: string
          opportunity_id: string
          organization_id: string
          source: string
          source_event_id?: string | null
          to_stage_id?: string | null
        }
        Update: {
          changed_by_user_id?: string | null
          created_at?: string
          from_stage_id?: string | null
          id?: string
          occurred_at?: string
          opportunity_id?: string
          organization_id?: string
          source?: string
          source_event_id?: string | null
          to_stage_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journey_stage_history_changed_by_user_id_fkey"
            columns: ["changed_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journey_stage_history_from_stage_id_fkey"
            columns: ["from_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journey_stage_history_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journey_stage_history_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "journey_stage_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journey_stage_history_to_stage_id_fkey"
            columns: ["to_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_chunks: {
        Row: {
          chunk_index: number
          content: string
          created_at: string | null
          embedding: string
          id: string
          item_id: string
          metadata: Json | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          chunk_index: number
          content: string
          created_at?: string | null
          embedding: string
          id?: string
          item_id: string
          metadata?: Json | null
          organization_id: string
        }
        Update: {
          chunk_index?: number
          content?: string
          created_at?: string | null
          embedding?: string
          id?: string
          item_id?: string
          metadata?: Json | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_chunks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_edit_requests: {
        Row: {
          applied_at: string | null
          confirmed_at: string | null
          conversation_id: string | null
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          organization_id: string
          proposed_changes: NonNullable<Json>
          status: string | null
          user_request: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          confirmed_at?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          organization_id: string
          proposed_changes?: NonNullable<Json>
          status?: string | null
          user_request: string
        }
        Update: {
          applied_at?: string | null
          confirmed_at?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          organization_id?: string
          proposed_changes?: NonNullable<Json>
          status?: string | null
          user_request?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_edit_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_embeddings: {
        Row: {
          agent_id: string | null
          content: string
          content_type: string
          created_at: string | null
          embedding: string | null
          id: string
          metadata: Json | null
          organization_id: string
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          content: string
          content_type: string
          created_at?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
          organization_id: string
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          content?: string
          content_type?: string
          created_at?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_embeddings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_embeddings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_history: {
        Row: {
          change_description: string | null
          change_source: string | null
          change_type: string | null
          changed_at: string | null
          changed_by: string | null
          conversation_context: Json | null
          id: string
          item_id: string | null
          new_content: string | null
          new_resolved_content: string | null
          new_title: string | null
          organization_id: string
          previous_content: string | null
          previous_resolved_content: string | null
          previous_title: string | null
        }
        ComputedFields: never
        Insert: {
          change_description?: string | null
          change_source?: string | null
          change_type?: string | null
          changed_at?: string | null
          changed_by?: string | null
          conversation_context?: Json | null
          id?: string
          item_id?: string | null
          new_content?: string | null
          new_resolved_content?: string | null
          new_title?: string | null
          organization_id: string
          previous_content?: string | null
          previous_resolved_content?: string | null
          previous_title?: string | null
        }
        Update: {
          change_description?: string | null
          change_source?: string | null
          change_type?: string | null
          changed_at?: string | null
          changed_by?: string | null
          conversation_context?: Json | null
          id?: string
          item_id?: string | null
          new_content?: string | null
          new_resolved_content?: string | null
          new_title?: string | null
          organization_id?: string
          previous_content?: string | null
          previous_resolved_content?: string | null
          previous_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_items: {
        Row: {
          agent_id: string | null
          category: string | null
          content: string | null
          content_hash: string | null
          created_at: string | null
          created_by: string | null
          error_message: string | null
          global_item_id: string | null
          id: string
          inherits_global: boolean | null
          is_active: boolean | null
          last_indexed_at: string | null
          metadata: Json | null
          needs_reindex: boolean | null
          organization_id: string
          product_id: string | null
          resolved_content: string | null
          scope: string | null
          source: string | null
          source_file_path: string | null
          source_url: string | null
          status: string | null
          title: string
          type: string
          updated_at: string | null
          updated_by: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          category?: string | null
          content?: string | null
          content_hash?: string | null
          created_at?: string | null
          created_by?: string | null
          error_message?: string | null
          global_item_id?: string | null
          id?: string
          inherits_global?: boolean | null
          is_active?: boolean | null
          last_indexed_at?: string | null
          metadata?: Json | null
          needs_reindex?: boolean | null
          organization_id: string
          product_id?: string | null
          resolved_content?: string | null
          scope?: string | null
          source?: string | null
          source_file_path?: string | null
          source_url?: string | null
          status?: string | null
          title: string
          type: string
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
        }
        Update: {
          agent_id?: string | null
          category?: string | null
          content?: string | null
          content_hash?: string | null
          created_at?: string | null
          created_by?: string | null
          error_message?: string | null
          global_item_id?: string | null
          id?: string
          inherits_global?: boolean | null
          is_active?: boolean | null
          last_indexed_at?: string | null
          metadata?: Json | null
          needs_reindex?: boolean | null
          organization_id?: string
          product_id?: string | null
          resolved_content?: string | null
          scope?: string | null
          source?: string | null
          source_file_path?: string | null
          source_url?: string | null
          status?: string | null
          title?: string
          type?: string
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_global_item_id_fkey"
            columns: ["global_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      kommo_user_mappings: {
        Row: {
          created_at: string | null
          id: string
          kommo_user_email: string | null
          kommo_user_id: number
          kommo_user_name: string | null
          organization_id: string
          seialz_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          kommo_user_email?: string | null
          kommo_user_id: number
          kommo_user_name?: string | null
          organization_id: string
          seialz_user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          kommo_user_email?: string | null
          kommo_user_id?: number
          kommo_user_name?: string | null
          organization_id?: string
          seialz_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kommo_user_mappings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kommo_user_mappings_seialz_user_id_fkey"
            columns: ["seialz_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_form_questions: {
        Row: {
          configured_at: string | null
          configured_by_user_id: string | null
          created_at: string
          custom_field_definition_id: string | null
          field_key: string
          field_label: string
          field_options: Json | null
          field_order: number
          field_type: string
          fixed_tag_id: string | null
          id: string
          is_configured: boolean
          lead_form_id: string
          mapped_to_contact_field: string | null
          mapping_strategy: string
          organization_id: string
          tag_color: string | null
          tag_prefix: string | null
          tag_strategy: string | null
          target_entity: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          configured_at?: string | null
          configured_by_user_id?: string | null
          created_at?: string
          custom_field_definition_id?: string | null
          field_key: string
          field_label: string
          field_options?: Json | null
          field_order?: number
          field_type: string
          fixed_tag_id?: string | null
          id?: string
          is_configured?: boolean
          lead_form_id: string
          mapped_to_contact_field?: string | null
          mapping_strategy?: string
          organization_id: string
          tag_color?: string | null
          tag_prefix?: string | null
          tag_strategy?: string | null
          target_entity?: string
          updated_at?: string
        }
        Update: {
          configured_at?: string | null
          configured_by_user_id?: string | null
          created_at?: string
          custom_field_definition_id?: string | null
          field_key?: string
          field_label?: string
          field_options?: Json | null
          field_order?: number
          field_type?: string
          fixed_tag_id?: string | null
          id?: string
          is_configured?: boolean
          lead_form_id?: string
          mapped_to_contact_field?: string | null
          mapping_strategy?: string
          organization_id?: string
          tag_color?: string | null
          tag_prefix?: string | null
          tag_strategy?: string | null
          target_entity?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_form_questions_configured_by_user_id_fkey"
            columns: ["configured_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_form_questions_custom_field_definition_id_fkey"
            columns: ["custom_field_definition_id"]
            isOneToOne: false
            referencedRelation: "custom_field_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_form_questions_fixed_tag_id_fkey"
            columns: ["fixed_tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_form_questions_lead_form_id_fkey"
            columns: ["lead_form_id"]
            isOneToOne: false
            referencedRelation: "lead_forms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_form_questions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_forms: {
        Row: {
          consecutive_errors: number
          created_at: string
          discovered_at: string
          has_phone_verification: boolean
          id: string
          is_mapping_configured: boolean
          is_monitored: boolean
          last_seen_leads_count: number | null
          last_sync_error: string | null
          last_sync_status: string | null
          last_synced_at: string | null
          last_synced_lead_created_time: string | null
          last_synced_lead_id: string | null
          meta_lead_page_id: string | null
          organization_id: string
          organization_integration_id: string | null
          provider: string
          provider_form_id: string
          provider_form_name: string
          provider_metadata: NonNullable<Json>
          questions_synced_at: string | null
          silent_empty_alerted_at: string | null
          total_synced_leads: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consecutive_errors?: number
          created_at?: string
          discovered_at?: string
          has_phone_verification?: boolean
          id?: string
          is_mapping_configured?: boolean
          is_monitored?: boolean
          last_seen_leads_count?: number | null
          last_sync_error?: string | null
          last_sync_status?: string | null
          last_synced_at?: string | null
          last_synced_lead_created_time?: string | null
          last_synced_lead_id?: string | null
          meta_lead_page_id?: string | null
          organization_id: string
          organization_integration_id?: string | null
          provider: string
          provider_form_id: string
          provider_form_name: string
          provider_metadata?: NonNullable<Json>
          questions_synced_at?: string | null
          silent_empty_alerted_at?: string | null
          total_synced_leads?: number
          updated_at?: string
        }
        Update: {
          consecutive_errors?: number
          created_at?: string
          discovered_at?: string
          has_phone_verification?: boolean
          id?: string
          is_mapping_configured?: boolean
          is_monitored?: boolean
          last_seen_leads_count?: number | null
          last_sync_error?: string | null
          last_sync_status?: string | null
          last_synced_at?: string | null
          last_synced_lead_created_time?: string | null
          last_synced_lead_id?: string | null
          meta_lead_page_id?: string | null
          organization_id?: string
          organization_integration_id?: string | null
          provider?: string
          provider_form_id?: string
          provider_form_name?: string
          provider_metadata?: NonNullable<Json>
          questions_synced_at?: string | null
          silent_empty_alerted_at?: string | null
          total_synced_leads?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_forms_meta_lead_page_id_fkey"
            columns: ["meta_lead_page_id"]
            isOneToOne: false
            referencedRelation: "meta_lead_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_forms_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_forms_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_ad_discovery_requests: {
        Row: {
          external_id: string
          organization_id: string
          requested_at: string
        }
        ComputedFields: never
        Insert: {
          external_id: string
          organization_id: string
          requested_at?: string
        }
        Update: {
          external_id?: string
          organization_id?: string
          requested_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_ad_discovery_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_attribution_ambiguities: {
        Row: {
          candidate_count: number
          candidate_ids: string[]
          contact_id: string
          created_at: string
          id: string
          match_kind: string
          organization_id: string
          resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          resolved_marketing_campaign_id: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          candidate_count: number
          candidate_ids: string[]
          contact_id: string
          created_at?: string
          id?: string
          match_kind: string
          organization_id: string
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_marketing_campaign_id?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          candidate_count?: number
          candidate_ids?: string[]
          contact_id?: string
          created_at?: string
          id?: string
          match_kind?: string
          organization_id?: string
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_marketing_campaign_id?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_attribution_ambigui_resolved_marketing_campaign__fkey"
            columns: ["resolved_marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_attribution_ambigui_resolved_marketing_campaign__fkey"
            columns: ["resolved_marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "marketing_attribution_ambigui_resolved_marketing_campaign__fkey"
            columns: ["resolved_marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "marketing_attribution_ambiguities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_attribution_ambiguities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaign_insights_daily: {
        Row: {
          clicks: number
          conversations_started: number
          cpc_cents: number | null
          cpm_cents: number | null
          created_at: string
          ctr_basis_points: number | null
          date: string
          fx_rate: number | null
          fx_rate_date: string | null
          id: string
          impressions: number
          inline_link_clicks: number
          leads_attributed: number
          marketing_campaign_id: string
          organization_id: string
          reach: number
          source_data: Json | null
          spend_cents: number
          spend_currency: string
          spend_original_cents: number | null
          synced_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          conversations_started?: number
          cpc_cents?: never
          cpm_cents?: never
          created_at?: string
          ctr_basis_points?: never
          date: string
          fx_rate?: number | null
          fx_rate_date?: string | null
          id?: string
          impressions?: number
          inline_link_clicks?: number
          leads_attributed?: number
          marketing_campaign_id: string
          organization_id: string
          reach?: number
          source_data?: Json | null
          spend_cents?: number
          spend_currency?: string
          spend_original_cents?: number | null
          synced_at?: string
          updated_at?: string
        }
        Update: {
          clicks?: number
          conversations_started?: number
          cpc_cents?: never
          cpm_cents?: never
          created_at?: string
          ctr_basis_points?: never
          date?: string
          fx_rate?: number | null
          fx_rate_date?: string | null
          id?: string
          impressions?: number
          inline_link_clicks?: number
          leads_attributed?: number
          marketing_campaign_id?: string
          organization_id?: string
          reach?: number
          source_data?: Json | null
          spend_cents?: number
          spend_currency?: string
          spend_original_cents?: number | null
          synced_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaign_insights_daily_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaign_insights_daily_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "marketing_campaign_insights_daily_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "marketing_campaign_insights_daily_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaign_spend_history: {
        Row: {
          clicks: number | null
          created_at: string
          id: string
          impressions: number | null
          leads_attributed: number | null
          marketing_campaign_id: string
          organization_id: string
          spend_cents: number
          spend_currency: string
          synced_at: string
          updated_at: string
          year_month: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number | null
          created_at?: string
          id?: string
          impressions?: number | null
          leads_attributed?: number | null
          marketing_campaign_id: string
          organization_id: string
          spend_cents?: number
          spend_currency?: string
          synced_at?: string
          updated_at?: string
          year_month: string
        }
        Update: {
          clicks?: number | null
          created_at?: string
          id?: string
          impressions?: number | null
          leads_attributed?: number | null
          marketing_campaign_id?: string
          organization_id?: string
          spend_cents?: number
          spend_currency?: string
          synced_at?: string
          updated_at?: string
          year_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaign_spend_history_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaign_spend_history_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "marketing_campaign_spend_history_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "marketing_campaign_spend_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          ad_id: string | null
          ad_name: string | null
          adset_id: string | null
          adset_name: string | null
          campaign_id: string | null
          campaign_name: string | null
          campaign_objective: string | null
          channel: string
          clicks: number | null
          created_at: string
          creative_body: string | null
          creative_headline: string | null
          creative_id: string | null
          creative_name: string | null
          creative_thumbnail_url: string | null
          deleted_at: string | null
          destination_url: string | null
          display_hierarchy: string | null
          display_name: string | null
          external_id: string
          id: string
          impressions: number | null
          last_synced_at: string | null
          metrics_synced_at: string | null
          organization_id: string
          platform: string
          platform_data: Json | null
          spend_currency: string | null
          spend_total_cents: number | null
          status: string | null
          sync_error: string | null
          sync_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          campaign_objective?: string | null
          channel: string
          clicks?: number | null
          created_at?: string
          creative_body?: string | null
          creative_headline?: string | null
          creative_id?: string | null
          creative_name?: string | null
          creative_thumbnail_url?: string | null
          deleted_at?: string | null
          destination_url?: string | null
          display_hierarchy?: string | null
          display_name?: string | null
          external_id: string
          id?: string
          impressions?: number | null
          last_synced_at?: string | null
          metrics_synced_at?: string | null
          organization_id: string
          platform: string
          platform_data?: Json | null
          spend_currency?: string | null
          spend_total_cents?: number | null
          status?: string | null
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string
        }
        Update: {
          ad_id?: string | null
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          campaign_objective?: string | null
          channel?: string
          clicks?: number | null
          created_at?: string
          creative_body?: string | null
          creative_headline?: string | null
          creative_id?: string | null
          creative_name?: string | null
          creative_thumbnail_url?: string | null
          deleted_at?: string | null
          destination_url?: string | null
          display_hierarchy?: string | null
          display_name?: string | null
          external_id?: string
          id?: string
          impressions?: number | null
          last_synced_at?: string | null
          metrics_synced_at?: string | null
          organization_id?: string
          platform?: string
          platform_data?: Json | null
          spend_currency?: string | null
          spend_total_cents?: number | null
          status?: string | null
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      message_analyses: {
        Row: {
          analysis_version: string
          buying_signals: NonNullable<Json>
          confidence: string | null
          conversation_stage: string | null
          created_at: string
          id: string
          intent: string | null
          is_template: boolean | null
          language_complexity: string | null
          message_id: string
          message_quality_score: number | null
          model: string
          objection_type: string | null
          organization_id: string
          raw_response: Json | null
          reasoning: string | null
          requires_human: boolean
          sentiment: string | null
          speaker_role: string | null
          tokens_used: number | null
          urgency_score: number | null
        }
        ComputedFields: never
        Insert: {
          analysis_version: string
          buying_signals?: NonNullable<Json>
          confidence?: string | null
          conversation_stage?: string | null
          created_at?: string
          id?: string
          intent?: string | null
          is_template?: boolean | null
          language_complexity?: string | null
          message_id: string
          message_quality_score?: number | null
          model: string
          objection_type?: string | null
          organization_id: string
          raw_response?: Json | null
          reasoning?: string | null
          requires_human?: boolean
          sentiment?: string | null
          speaker_role?: string | null
          tokens_used?: number | null
          urgency_score?: number | null
        }
        Update: {
          analysis_version?: string
          buying_signals?: NonNullable<Json>
          confidence?: string | null
          conversation_stage?: string | null
          created_at?: string
          id?: string
          intent?: string | null
          is_template?: boolean | null
          language_complexity?: string | null
          message_id?: string
          message_quality_score?: number | null
          model?: string
          objection_type?: string | null
          organization_id?: string
          raw_response?: Json | null
          reasoning?: string | null
          requires_human?: boolean
          sentiment?: string | null
          speaker_role?: string | null
          tokens_used?: number | null
          urgency_score?: number | null
        }
        Relationships: []
      }
      message_edit_history: {
        Row: {
          created_at: string
          edit_count_after: number
          edited_by_user_id: string
          id: string
          message_id: string
          new_content: string
          organization_id: string
          previous_content: string | null
          provider: string
          provider_edit_key_id: string | null
          provider_response: Json | null
          provider_status: string
          thread_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edit_count_after: number
          edited_by_user_id: string
          id?: string
          message_id: string
          new_content: string
          organization_id: string
          previous_content?: string | null
          provider: string
          provider_edit_key_id?: string | null
          provider_response?: Json | null
          provider_status?: string
          thread_id?: string | null
        }
        Update: {
          created_at?: string
          edit_count_after?: number
          edited_by_user_id?: string
          id?: string
          message_id?: string
          new_content?: string
          organization_id?: string
          previous_content?: string | null
          provider?: string
          provider_edit_key_id?: string | null
          provider_response?: Json | null
          provider_status?: string
          thread_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "message_edit_history_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_response_times: {
        Row: {
          contact_id: string | null
          created_at: string
          id: string
          inbound_at: string
          inbound_message_id: string
          opportunity_id: string | null
          organization_id: string
          outbound_at: string
          outbound_message_id: string
          response_seconds: number
          thread_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          id?: string
          inbound_at: string
          inbound_message_id: string
          opportunity_id?: string | null
          organization_id: string
          outbound_at: string
          outbound_message_id: string
          response_seconds: number
          thread_id: string
          user_id?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          id?: string
          inbound_at?: string
          inbound_message_id?: string
          opportunity_id?: string | null
          organization_id?: string
          outbound_at?: string
          outbound_message_id?: string
          response_seconds?: number
          thread_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      message_snippets: {
        Row: {
          allowed_purposes: string[]
          body: string
          category: string | null
          created_at: string
          created_by: string | null
          id: string
          interactive: Json | null
          is_active: boolean
          last_used_at: string | null
          organization_id: string
          shortcut: string | null
          title: string
          updated_at: string
          usage_count: number
        }
        ComputedFields: never
        Insert: {
          allowed_purposes?: string[]
          body: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          interactive?: Json | null
          is_active?: boolean
          last_used_at?: string | null
          organization_id: string
          shortcut?: string | null
          title: string
          updated_at?: string
          usage_count?: number
        }
        Update: {
          allowed_purposes?: string[]
          body?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          interactive?: Json | null
          is_active?: boolean
          last_used_at?: string | null
          organization_id?: string
          shortcut?: string | null
          title?: string
          updated_at?: string
          usage_count?: number
        }
        Relationships: []
      }
      message_thread_merge_audit: {
        Row: {
          batch_id: string
          business_context: string | null
          contact_id: string
          executed_at: string
          id: string
          loser_prev_status: string | null
          loser_snapshot: NonNullable<Json>
          loser_thread_id: string
          merge_seq: number
          moved_ai_agent_logs: number
          moved_ai_inter_logs: number
          moved_assign_hist: number
          moved_messages: number
          moved_reads: number
          moved_response_times: number
          moved_scheduled: number
          moved_tasks: number
          organization_id: string
          primary_endpoint_id: string | null
          unmerged_at: string | null
          winner_snapshot: NonNullable<Json>
          winner_thread_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          business_context?: string | null
          contact_id: string
          executed_at?: string
          id?: string
          loser_prev_status?: string | null
          loser_snapshot: NonNullable<Json>
          loser_thread_id: string
          merge_seq?: number
          moved_ai_agent_logs?: number
          moved_ai_inter_logs?: number
          moved_assign_hist?: number
          moved_messages?: number
          moved_reads?: number
          moved_response_times?: number
          moved_scheduled?: number
          moved_tasks?: number
          organization_id: string
          primary_endpoint_id?: string | null
          unmerged_at?: string | null
          winner_snapshot: NonNullable<Json>
          winner_thread_id: string
        }
        Update: {
          batch_id?: string
          business_context?: string | null
          contact_id?: string
          executed_at?: string
          id?: string
          loser_prev_status?: string | null
          loser_snapshot?: NonNullable<Json>
          loser_thread_id?: string
          merge_seq?: number
          moved_ai_agent_logs?: number
          moved_ai_inter_logs?: number
          moved_assign_hist?: number
          moved_messages?: number
          moved_reads?: number
          moved_response_times?: number
          moved_scheduled?: number
          moved_tasks?: number
          organization_id?: string
          primary_endpoint_id?: string | null
          unmerged_at?: string | null
          winner_snapshot?: NonNullable<Json>
          winner_thread_id?: string
        }
        Relationships: []
      }
      message_thread_reads: {
        Row: {
          last_read_at: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_read_at?: string
          thread_id: string
          user_id: string
        }
        Update: {
          last_read_at?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_thread_reads_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_thread_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      message_threads: {
        Row: {
          agent_typing: boolean | null
          agent_typing_at: string | null
          ai_agent_closed_at: string | null
          ai_agent_id: string | null
          ai_agent_paused_until: string | null
          ai_agent_release_reason: string | null
          ai_agent_released_at: string | null
          ai_agent_reply_claim_message_id: string | null
          ai_followup_count: number
          ai_followup_last_at: string | null
          assigned_at: string | null
          assigned_user_id: string | null
          awaiting_button_response: boolean | null
          business_context: string | null
          button_options: Json | null
          category_id: string | null
          channel: string | null
          contact_id: string
          created_at: string | null
          external_id: string | null
          first_human_response_at: string | null
          first_response_at: string | null
          id: string
          last_inbound_at: string | null
          last_message_at: string | null
          last_message_content: string | null
          last_message_direction: string | null
          last_message_id: string | null
          last_routing_decision: Json | null
          merged_into_thread_id: string | null
          needs_human_attention: boolean | null
          opportunity_id: string | null
          organization_id: string
          original_owner_user_id: string | null
          primary_endpoint_id: string | null
          priority: string
          resolved_at: string | null
          sla_first_response_target_at: string | null
          sla_resolution_target_at: string | null
          status: string
          subject: string | null
          updated_at: string | null
          waiting_started_at: string | null
          whatsapp_last_inbound_at: string | null
        }
        ComputedFields: never
        Insert: {
          agent_typing?: boolean | null
          agent_typing_at?: string | null
          ai_agent_closed_at?: string | null
          ai_agent_id?: string | null
          ai_agent_paused_until?: string | null
          ai_agent_release_reason?: string | null
          ai_agent_released_at?: string | null
          ai_agent_reply_claim_message_id?: string | null
          ai_followup_count?: number
          ai_followup_last_at?: string | null
          assigned_at?: string | null
          assigned_user_id?: string | null
          awaiting_button_response?: boolean | null
          business_context?: string | null
          button_options?: Json | null
          category_id?: string | null
          channel?: string | null
          contact_id: string
          created_at?: string | null
          external_id?: string | null
          first_human_response_at?: string | null
          first_response_at?: string | null
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_message_content?: string | null
          last_message_direction?: string | null
          last_message_id?: string | null
          last_routing_decision?: Json | null
          merged_into_thread_id?: string | null
          needs_human_attention?: boolean | null
          opportunity_id?: string | null
          organization_id: string
          original_owner_user_id?: string | null
          primary_endpoint_id?: string | null
          priority?: string
          resolved_at?: string | null
          sla_first_response_target_at?: string | null
          sla_resolution_target_at?: string | null
          status?: string
          subject?: string | null
          updated_at?: string | null
          waiting_started_at?: string | null
          whatsapp_last_inbound_at?: string | null
        }
        Update: {
          agent_typing?: boolean | null
          agent_typing_at?: string | null
          ai_agent_closed_at?: string | null
          ai_agent_id?: string | null
          ai_agent_paused_until?: string | null
          ai_agent_release_reason?: string | null
          ai_agent_released_at?: string | null
          ai_agent_reply_claim_message_id?: string | null
          ai_followup_count?: number
          ai_followup_last_at?: string | null
          assigned_at?: string | null
          assigned_user_id?: string | null
          awaiting_button_response?: boolean | null
          business_context?: string | null
          button_options?: Json | null
          category_id?: string | null
          channel?: string | null
          contact_id?: string
          created_at?: string | null
          external_id?: string | null
          first_human_response_at?: string | null
          first_response_at?: string | null
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_message_content?: string | null
          last_message_direction?: string | null
          last_message_id?: string | null
          last_routing_decision?: Json | null
          merged_into_thread_id?: string | null
          needs_human_attention?: boolean | null
          opportunity_id?: string | null
          organization_id?: string
          original_owner_user_id?: string | null
          primary_endpoint_id?: string | null
          priority?: string
          resolved_at?: string | null
          sla_first_response_target_at?: string | null
          sla_resolution_target_at?: string | null
          status?: string
          subject?: string | null
          updated_at?: string | null
          waiting_started_at?: string | null
          whatsapp_last_inbound_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "message_threads_ai_agent_id_fkey"
            columns: ["ai_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "support_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_merged_into_thread_id_fkey"
            columns: ["merged_into_thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "message_threads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_original_owner_user_id_fkey"
            columns: ["original_owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_primary_endpoint_id_fkey"
            columns: ["primary_endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      message_threads_business_context_backfill: {
        Row: {
          confidence_score: number
          created_at: string
          endpoint_id: string | null
          endpoint_purpose_at_backfill: string | null
          id: string
          method: string
          migration_version: string
          new_business_context: string
          old_business_context: string | null
          organization_id: string
          thread_created_at: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          confidence_score: number
          created_at?: string
          endpoint_id?: string | null
          endpoint_purpose_at_backfill?: string | null
          id?: string
          method: string
          migration_version: string
          new_business_context: string
          old_business_context?: string | null
          organization_id: string
          thread_created_at?: string | null
          thread_id: string
        }
        Update: {
          confidence_score?: number
          created_at?: string
          endpoint_id?: string | null
          endpoint_purpose_at_backfill?: string | null
          id?: string
          method?: string
          migration_version?: string
          new_business_context?: string
          old_business_context?: string | null
          organization_id?: string
          thread_created_at?: string | null
          thread_id?: string
        }
        Relationships: []
      }
      message_threads_business_context_backfill_20260703: {
        Row: {
          applied_at: string
          id: string
          msgs_post_cutoff_count: number
          new_business_context: string
          old_business_context: string | null
          organization_id: string
          primary_endpoint_id: string | null
          primary_endpoint_purpose: string | null
          reason: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          id?: string
          msgs_post_cutoff_count?: number
          new_business_context: string
          old_business_context?: string | null
          organization_id: string
          primary_endpoint_id?: string | null
          primary_endpoint_purpose?: string | null
          reason: string
          thread_id: string
        }
        Update: {
          applied_at?: string
          id?: string
          msgs_post_cutoff_count?: number
          new_business_context?: string
          old_business_context?: string | null
          organization_id?: string
          primary_endpoint_id?: string | null
          primary_endpoint_purpose?: string | null
          reason?: string
          thread_id?: string
        }
        Relationships: []
      }
      message_threads_business_context_backfill_7027_to_cs_20260706: {
        Row: {
          applied_at: string
          created_at: string | null
          id: string
          last_message_at: string | null
          new_business_context: string
          old_business_context: string | null
          primary_endpoint_id: string
          reason: string
          status: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          created_at?: string | null
          id?: string
          last_message_at?: string | null
          new_business_context: string
          old_business_context?: string | null
          primary_endpoint_id: string
          reason?: string
          status?: string | null
          thread_id: string
        }
        Update: {
          applied_at?: string
          created_at?: string | null
          id?: string
          last_message_at?: string | null
          new_business_context?: string
          old_business_context?: string | null
          primary_endpoint_id?: string
          reason?: string
          status?: string | null
          thread_id?: string
        }
        Relationships: []
      }
      message_threads_business_context_backfill_null_20260703: {
        Row: {
          applied_at: string
          id: string
          inferred_from: string
          msg_endpoint_purpose: string | null
          new_business_context: string
          old_business_context: string | null
          organization_id: string
          primary_endpoint_id: string | null
          primary_endpoint_purpose: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          id?: string
          inferred_from: string
          msg_endpoint_purpose?: string | null
          new_business_context: string
          old_business_context?: string | null
          organization_id: string
          primary_endpoint_id?: string | null
          primary_endpoint_purpose?: string | null
          thread_id: string
        }
        Update: {
          applied_at?: string
          id?: string
          inferred_from?: string
          msg_endpoint_purpose?: string | null
          new_business_context?: string
          old_business_context?: string | null
          organization_id?: string
          primary_endpoint_id?: string | null
          primary_endpoint_purpose?: string | null
          thread_id?: string
        }
        Relationships: []
      }
      message_threads_primary_endpoint_backfill: {
        Row: {
          confidence_score: number
          created_at: string
          id: string
          method: string
          migration_version: string
          new_primary_endpoint_id: string
          old_primary_endpoint_id: string | null
          organization_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          confidence_score: number
          created_at?: string
          id?: string
          method: string
          migration_version: string
          new_primary_endpoint_id: string
          old_primary_endpoint_id?: string | null
          organization_id: string
          thread_id: string
        }
        Update: {
          confidence_score?: number
          created_at?: string
          id?: string
          method?: string
          migration_version?: string
          new_primary_endpoint_id?: string
          old_primary_endpoint_id?: string | null
          organization_id?: string
          thread_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          ai_analysis_version: string | null
          ai_analyzed_at: string | null
          ai_processed: boolean | null
          content: string
          created_at: string | null
          deleted_at: string | null
          direction: string | null
          edit_count: number
          edited_at: string | null
          edited_by_user_id: string | null
          endpoint_id: string | null
          error_code: string | null
          error_message: string | null
          id: string
          intent: string | null
          is_internal_note: boolean
          is_sample: boolean | null
          media_type: string | null
          media_urls: Json | null
          merged_from_thread_id: string | null
          metadata: Json | null
          organization_id: string
          reply_to_message_id: string | null
          response_time_seconds: number | null
          sender_agent_id: string | null
          sender_name: string | null
          sender_type: string | null
          sender_user_id: string | null
          sent_at: string | null
          sentiment: string | null
          template_id: string | null
          thread_id: string
          urgency_score: number | null
          whatsapp_message_sid: string | null
          whatsapp_status: string | null
        }
        ComputedFields: never
        Insert: {
          ai_analysis_version?: string | null
          ai_analyzed_at?: string | null
          ai_processed?: boolean | null
          content: string
          created_at?: string | null
          deleted_at?: string | null
          direction?: string | null
          edit_count?: number
          edited_at?: string | null
          edited_by_user_id?: string | null
          endpoint_id?: string | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          intent?: string | null
          is_internal_note?: boolean
          is_sample?: boolean | null
          media_type?: string | null
          media_urls?: Json | null
          merged_from_thread_id?: string | null
          metadata?: Json | null
          organization_id: string
          reply_to_message_id?: string | null
          response_time_seconds?: number | null
          sender_agent_id?: string | null
          sender_name?: string | null
          sender_type?: string | null
          sender_user_id?: string | null
          sent_at?: string | null
          sentiment?: string | null
          template_id?: string | null
          thread_id: string
          urgency_score?: number | null
          whatsapp_message_sid?: string | null
          whatsapp_status?: string | null
        }
        Update: {
          ai_analysis_version?: string | null
          ai_analyzed_at?: string | null
          ai_processed?: boolean | null
          content?: string
          created_at?: string | null
          deleted_at?: string | null
          direction?: string | null
          edit_count?: number
          edited_at?: string | null
          edited_by_user_id?: string | null
          endpoint_id?: string | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          intent?: string | null
          is_internal_note?: boolean
          is_sample?: boolean | null
          media_type?: string | null
          media_urls?: Json | null
          merged_from_thread_id?: string | null
          metadata?: Json | null
          organization_id?: string
          reply_to_message_id?: string | null
          response_time_seconds?: number | null
          sender_agent_id?: string | null
          sender_name?: string | null
          sender_type?: string | null
          sender_user_id?: string | null
          sent_at?: string | null
          sentiment?: string | null
          template_id?: string | null
          thread_id?: string
          urgency_score?: number | null
          whatsapp_message_sid?: string | null
          whatsapp_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_edited_by_user_id_fkey"
            columns: ["edited_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_message_id_fkey"
            columns: ["reply_to_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_agent_id_fkey"
            columns: ["sender_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      messages_endpoint_backfill_2b: {
        Row: {
          backfilled_at: string
          id: number
          message_id: string
          method: string
          migration_version: string
          new_endpoint_id: string
          old_endpoint_id: string | null
          thread_id: string | null
        }
        ComputedFields: never
        Insert: {
          backfilled_at?: string
          id?: number
          message_id: string
          method: string
          migration_version?: string
          new_endpoint_id: string
          old_endpoint_id?: string | null
          thread_id?: string | null
        }
        Update: {
          backfilled_at?: string
          id?: number
          message_id?: string
          method?: string
          migration_version?: string
          new_endpoint_id?: string
          old_endpoint_id?: string | null
          thread_id?: string | null
        }
        Relationships: []
      }
      messaging_line_endpoints: {
        Row: {
          created_at: string
          endpoint_id: string
          id: string
          is_active: boolean
          line_id: string
          linked_at: string
          organization_id: string
          unlinked_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint_id: string
          id?: string
          is_active?: boolean
          line_id: string
          linked_at?: string
          organization_id: string
          unlinked_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          endpoint_id?: string
          id?: string
          is_active?: boolean
          line_id?: string
          linked_at?: string
          organization_id?: string
          unlinked_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messaging_line_endpoints_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_line_endpoints_line_id_fkey"
            columns: ["line_id"]
            isOneToOne: false
            referencedRelation: "messaging_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_line_endpoints_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      messaging_line_rotations: {
        Row: {
          from_endpoint_id: string | null
          id: string
          line_id: string
          organization_id: string
          reason: string | null
          rotated_at: string
          rotated_by_user_id: string | null
          to_endpoint_id: string | null
        }
        ComputedFields: never
        Insert: {
          from_endpoint_id?: string | null
          id?: string
          line_id: string
          organization_id: string
          reason?: string | null
          rotated_at?: string
          rotated_by_user_id?: string | null
          to_endpoint_id?: string | null
        }
        Update: {
          from_endpoint_id?: string | null
          id?: string
          line_id?: string
          organization_id?: string
          reason?: string | null
          rotated_at?: string
          rotated_by_user_id?: string | null
          to_endpoint_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messaging_line_rotations_from_endpoint_id_fkey"
            columns: ["from_endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_line_rotations_line_id_fkey"
            columns: ["line_id"]
            isOneToOne: false
            referencedRelation: "messaging_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_line_rotations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_line_rotations_rotated_by_user_id_fkey"
            columns: ["rotated_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_line_rotations_to_endpoint_id_fkey"
            columns: ["to_endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      messaging_lines: {
        Row: {
          active_endpoint_id: string | null
          channel: string
          created_at: string
          id: string
          inbox_key: string
          is_active: boolean
          key: string | null
          name: string
          organization_id: string
          owner_user_id: string | null
          route_slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_endpoint_id?: string | null
          channel?: string
          created_at?: string
          id?: string
          inbox_key: string
          is_active?: boolean
          key?: string | null
          name: string
          organization_id: string
          owner_user_id?: string | null
          route_slug: string
          updated_at?: string
        }
        Update: {
          active_endpoint_id?: string | null
          channel?: string
          created_at?: string
          id?: string
          inbox_key?: string
          is_active?: boolean
          key?: string | null
          name?: string
          organization_id?: string
          owner_user_id?: string | null
          route_slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messaging_lines_active_endpoint_id_fkey"
            columns: ["active_endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messaging_lines_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ad_creatives: {
        Row: {
          ad_account_asset_id: string | null
          body: string | null
          connection_id: string
          created_at: string
          external_id: string
          id: string
          name: string | null
          object_story_spec: Json | null
          organization_id: string
          parser_version: string | null
          raw: Json | null
          source_api_version: string | null
          synced_at: string | null
          thumbnail_url: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_asset_id?: string | null
          body?: string | null
          connection_id: string
          created_at?: string
          external_id: string
          id?: string
          name?: string | null
          object_story_spec?: Json | null
          organization_id: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          synced_at?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          ad_account_asset_id?: string | null
          body?: string | null
          connection_id?: string
          created_at?: string
          external_id?: string
          id?: string
          name?: string | null
          object_story_spec?: Json | null
          organization_id?: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          synced_at?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_creatives_ad_account_asset_id_fkey"
            columns: ["ad_account_asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_creatives_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_creatives_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ad_insights: {
        Row: {
          account_timezone: string | null
          actions: Json | null
          ad_account_asset_id: string | null
          ad_id: string | null
          attribution_setting: string | null
          clicks: number | null
          connection_id: string
          conversations_started: number | null
          cpc_cents: number | null
          cpm_cents: number | null
          created_at: string
          ctr_basis_points: number | null
          date: string
          entity_external_id: string
          id: string
          impressions: number | null
          inline_link_clicks: number | null
          leads_attributed: number | null
          level: string
          organization_id: string
          parser_version: string | null
          raw: Json | null
          reach: number | null
          source_api_version: string | null
          spend_cents: number | null
          spend_currency: string | null
          synced_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_timezone?: string | null
          actions?: Json | null
          ad_account_asset_id?: string | null
          ad_id?: string | null
          attribution_setting?: string | null
          clicks?: number | null
          connection_id: string
          conversations_started?: number | null
          cpc_cents?: number | null
          cpm_cents?: number | null
          created_at?: string
          ctr_basis_points?: number | null
          date: string
          entity_external_id: string
          id?: string
          impressions?: number | null
          inline_link_clicks?: number | null
          leads_attributed?: number | null
          level?: string
          organization_id: string
          parser_version?: string | null
          raw?: Json | null
          reach?: number | null
          source_api_version?: string | null
          spend_cents?: number | null
          spend_currency?: string | null
          synced_at?: string | null
          updated_at?: string
        }
        Update: {
          account_timezone?: string | null
          actions?: Json | null
          ad_account_asset_id?: string | null
          ad_id?: string | null
          attribution_setting?: string | null
          clicks?: number | null
          connection_id?: string
          conversations_started?: number | null
          cpc_cents?: number | null
          cpm_cents?: number | null
          created_at?: string
          ctr_basis_points?: number | null
          date?: string
          entity_external_id?: string
          id?: string
          impressions?: number | null
          inline_link_clicks?: number | null
          leads_attributed?: number | null
          level?: string
          organization_id?: string
          parser_version?: string | null
          raw?: Json | null
          reach?: number | null
          source_api_version?: string | null
          spend_cents?: number | null
          spend_currency?: string | null
          synced_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_insights_ad_account_asset_id_fkey"
            columns: ["ad_account_asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_insights_ad_id_fkey"
            columns: ["ad_id"]
            isOneToOne: false
            referencedRelation: "meta_ads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_insights_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_insights_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ad_sets: {
        Row: {
          ad_account_asset_id: string | null
          billing_event: string | null
          budget_currency: string | null
          campaign_external_id: string | null
          campaign_id: string | null
          connection_id: string
          created_at: string
          daily_budget_cents: number | null
          deleted_at: string | null
          effective_status: string | null
          end_time: string | null
          external_id: string
          id: string
          lifetime_budget_cents: number | null
          name: string | null
          optimization_goal: string | null
          organization_id: string
          parser_version: string | null
          raw: Json | null
          source_api_version: string | null
          start_time: string | null
          status: string | null
          synced_at: string | null
          targeting: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_asset_id?: string | null
          billing_event?: string | null
          budget_currency?: string | null
          campaign_external_id?: string | null
          campaign_id?: string | null
          connection_id: string
          created_at?: string
          daily_budget_cents?: number | null
          deleted_at?: string | null
          effective_status?: string | null
          end_time?: string | null
          external_id: string
          id?: string
          lifetime_budget_cents?: number | null
          name?: string | null
          optimization_goal?: string | null
          organization_id: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          start_time?: string | null
          status?: string | null
          synced_at?: string | null
          targeting?: Json | null
          updated_at?: string
        }
        Update: {
          ad_account_asset_id?: string | null
          billing_event?: string | null
          budget_currency?: string | null
          campaign_external_id?: string | null
          campaign_id?: string | null
          connection_id?: string
          created_at?: string
          daily_budget_cents?: number | null
          deleted_at?: string | null
          effective_status?: string | null
          end_time?: string | null
          external_id?: string
          id?: string
          lifetime_budget_cents?: number | null
          name?: string | null
          optimization_goal?: string | null
          organization_id?: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          start_time?: string | null
          status?: string | null
          synced_at?: string | null
          targeting?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_sets_ad_account_asset_id_fkey"
            columns: ["ad_account_asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_sets_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "meta_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_sets_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_sets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ads: {
        Row: {
          ad_account_asset_id: string | null
          ad_set_external_id: string | null
          ad_set_id: string | null
          campaign_external_id: string | null
          campaign_id: string | null
          connection_id: string
          created_at: string
          created_time: string | null
          creative_external_id: string | null
          creative_id: string | null
          deleted_at: string | null
          destination_url: string | null
          effective_status: string | null
          external_id: string
          id: string
          name: string | null
          organization_id: string
          parser_version: string | null
          raw: Json | null
          source_api_version: string | null
          status: string | null
          synced_at: string | null
          updated_at: string
          updated_time: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_asset_id?: string | null
          ad_set_external_id?: string | null
          ad_set_id?: string | null
          campaign_external_id?: string | null
          campaign_id?: string | null
          connection_id: string
          created_at?: string
          created_time?: string | null
          creative_external_id?: string | null
          creative_id?: string | null
          deleted_at?: string | null
          destination_url?: string | null
          effective_status?: string | null
          external_id: string
          id?: string
          name?: string | null
          organization_id: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          status?: string | null
          synced_at?: string | null
          updated_at?: string
          updated_time?: string | null
        }
        Update: {
          ad_account_asset_id?: string | null
          ad_set_external_id?: string | null
          ad_set_id?: string | null
          campaign_external_id?: string | null
          campaign_id?: string | null
          connection_id?: string
          created_at?: string
          created_time?: string | null
          creative_external_id?: string | null
          creative_id?: string | null
          deleted_at?: string | null
          destination_url?: string | null
          effective_status?: string | null
          external_id?: string
          id?: string
          name?: string | null
          organization_id?: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          status?: string | null
          synced_at?: string | null
          updated_at?: string
          updated_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_ads_ad_account_asset_id_fkey"
            columns: ["ad_account_asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ads_ad_set_id_fkey"
            columns: ["ad_set_id"]
            isOneToOne: false
            referencedRelation: "meta_ad_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "meta_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ads_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ads_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "meta_ad_creatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_app_credentials: {
        Row: {
          access_token_encrypted: string
          app_id: string
          app_secret_encrypted: string
          created_at: string
          created_by_user_id: string | null
          id: string
          organization_id: string
          updated_at: string
          verify_token_encrypted: string | null
        }
        ComputedFields: never
        Insert: {
          access_token_encrypted: string
          app_id: string
          app_secret_encrypted: string
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          organization_id: string
          updated_at?: string
          verify_token_encrypted?: string | null
        }
        Update: {
          access_token_encrypted?: string
          app_id?: string
          app_secret_encrypted?: string
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          organization_id?: string
          updated_at?: string
          verify_token_encrypted?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_app_credentials_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_app_credentials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_assets: {
        Row: {
          asset_type: string
          connection_id: string
          created_at: string
          external_id: string
          id: string
          metadata: NonNullable<Json>
          name: string | null
          organization_id: string
          parent_asset_id: string | null
          selection_state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_type: string
          connection_id: string
          created_at?: string
          external_id: string
          id?: string
          metadata?: NonNullable<Json>
          name?: string | null
          organization_id: string
          parent_asset_id?: string | null
          selection_state?: string
          updated_at?: string
        }
        Update: {
          asset_type?: string
          connection_id?: string
          created_at?: string
          external_id?: string
          id?: string
          metadata?: NonNullable<Json>
          name?: string | null
          organization_id?: string
          parent_asset_id?: string | null
          selection_state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_assets_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_assets_parent_asset_id_fkey"
            columns: ["parent_asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_campaigns: {
        Row: {
          ad_account_asset_id: string | null
          budget_currency: string | null
          connection_id: string
          created_at: string
          created_time: string | null
          daily_budget_cents: number | null
          deleted_at: string | null
          effective_status: string | null
          external_id: string
          id: string
          lifetime_budget_cents: number | null
          name: string | null
          objective: string | null
          organization_id: string
          parser_version: string | null
          raw: Json | null
          source_api_version: string | null
          start_time: string | null
          status: string | null
          stop_time: string | null
          synced_at: string | null
          updated_at: string
          updated_time: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_asset_id?: string | null
          budget_currency?: string | null
          connection_id: string
          created_at?: string
          created_time?: string | null
          daily_budget_cents?: number | null
          deleted_at?: string | null
          effective_status?: string | null
          external_id: string
          id?: string
          lifetime_budget_cents?: number | null
          name?: string | null
          objective?: string | null
          organization_id: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          start_time?: string | null
          status?: string | null
          stop_time?: string | null
          synced_at?: string | null
          updated_at?: string
          updated_time?: string | null
        }
        Update: {
          ad_account_asset_id?: string | null
          budget_currency?: string | null
          connection_id?: string
          created_at?: string
          created_time?: string | null
          daily_budget_cents?: number | null
          deleted_at?: string | null
          effective_status?: string | null
          external_id?: string
          id?: string
          lifetime_budget_cents?: number | null
          name?: string | null
          objective?: string | null
          organization_id?: string
          parser_version?: string | null
          raw?: Json | null
          source_api_version?: string | null
          start_time?: string | null
          status?: string | null
          stop_time?: string | null
          synced_at?: string | null
          updated_at?: string
          updated_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_campaigns_ad_account_asset_id_fkey"
            columns: ["ad_account_asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_campaigns_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_connection_audit: {
        Row: {
          action: string
          actor_user_id: string | null
          connection_id: string | null
          created_at: string
          detail: NonNullable<Json>
          id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          connection_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          organization_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          connection_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_connection_audit_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_connection_audit_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_connection_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_connection_credentials: {
        Row: {
          connection_id: string
          created_at: string
          id: string
          token_encrypted: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          created_at?: string
          id?: string
          token_encrypted: string
          updated_at?: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          id?: string
          token_encrypted?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_connection_credentials_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: true
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_connection_intents: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          organization_id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          organization_id: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_connection_intents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_connection_intents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_connections: {
        Row: {
          activation_state: string
          app_id: string | null
          authorizing_meta_user_id: string | null
          authorizing_meta_user_name: string | null
          config_id: string | null
          created_at: string
          created_by_user_id: string | null
          data_access_expires_at: string | null
          expires_at: string | null
          granted_scopes: string[]
          granular_scopes: Json | null
          id: string
          last_health: string | null
          last_token_check_at: string | null
          organization_id: string
          source: string
          status: string
          token_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_state?: string
          app_id?: string | null
          authorizing_meta_user_id?: string | null
          authorizing_meta_user_name?: string | null
          config_id?: string | null
          created_at?: string
          created_by_user_id?: string | null
          data_access_expires_at?: string | null
          expires_at?: string | null
          granted_scopes?: string[]
          granular_scopes?: Json | null
          id?: string
          last_health?: string | null
          last_token_check_at?: string | null
          organization_id: string
          source?: string
          status?: string
          token_type?: string
          updated_at?: string
        }
        Update: {
          activation_state?: string
          app_id?: string | null
          authorizing_meta_user_id?: string | null
          authorizing_meta_user_name?: string | null
          config_id?: string | null
          created_at?: string
          created_by_user_id?: string | null
          data_access_expires_at?: string | null
          expires_at?: string | null
          granted_scopes?: string[]
          granular_scopes?: Json | null
          id?: string
          last_health?: string | null
          last_token_check_at?: string | null
          organization_id?: string
          source?: string
          status?: string
          token_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_connections_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_data_deletion_requests: {
        Row: {
          completed_at: string | null
          connection_id: string | null
          created_at: string
          evidence: NonNullable<Json>
          id: string
          meta_user_id: string | null
          organization_id: string | null
          origin: string
          request_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          connection_id?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          meta_user_id?: string | null
          organization_id?: string | null
          origin: string
          request_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          connection_id?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          meta_user_id?: string | null
          organization_id?: string | null
          origin?: string
          request_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_data_deletion_requests_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_data_deletion_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_lead_pages: {
        Row: {
          created_at: string
          discovered_at: string
          id: string
          is_active: boolean
          last_health_check_at: string | null
          last_health_check_error: string | null
          last_health_check_status: string | null
          meta_business_id: string | null
          meta_page_category: string | null
          meta_page_id: string
          meta_page_name: string
          organization_id: string
          organization_integration_id: string
          page_access_token_encrypted: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discovered_at?: string
          id?: string
          is_active?: boolean
          last_health_check_at?: string | null
          last_health_check_error?: string | null
          last_health_check_status?: string | null
          meta_business_id?: string | null
          meta_page_category?: string | null
          meta_page_id: string
          meta_page_name: string
          organization_id: string
          organization_integration_id: string
          page_access_token_encrypted: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          discovered_at?: string
          id?: string
          is_active?: boolean
          last_health_check_at?: string | null
          last_health_check_error?: string | null
          last_health_check_status?: string | null
          meta_business_id?: string | null
          meta_page_category?: string | null
          meta_page_id?: string
          meta_page_name?: string
          organization_id?: string
          organization_integration_id?: string
          page_access_token_encrypted?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_lead_pages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_lead_pages_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_media: {
        Row: {
          asset_id: string | null
          caption: string | null
          connection_id: string
          created_at: string
          external_id: string
          id: string
          media_type: string | null
          organization_id: string
          parser_version: string | null
          permalink: string | null
          platform: string
          published_at: string | null
          raw: Json | null
          source_api_version: string | null
          synced_at: string | null
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          caption?: string | null
          connection_id: string
          created_at?: string
          external_id: string
          id?: string
          media_type?: string | null
          organization_id: string
          parser_version?: string | null
          permalink?: string | null
          platform: string
          published_at?: string | null
          raw?: Json | null
          source_api_version?: string | null
          synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          caption?: string | null
          connection_id?: string
          created_at?: string
          external_id?: string
          id?: string
          media_type?: string | null
          organization_id?: string
          parser_version?: string | null
          permalink?: string | null
          platform?: string
          published_at?: string | null
          raw?: Json | null
          source_api_version?: string | null
          synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_media_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_media_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_media_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_media_insights: {
        Row: {
          comments: number | null
          connection_id: string
          created_at: string
          end_time: string | null
          engagement: number | null
          id: string
          impressions: number | null
          likes: number | null
          media_id: string
          organization_id: string
          parser_version: string | null
          period: string
          raw: Json | null
          reach: number | null
          saves: number | null
          shares: number | null
          source_api_version: string | null
          synced_at: string | null
          updated_at: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          comments?: number | null
          connection_id: string
          created_at?: string
          end_time?: string | null
          engagement?: number | null
          id?: string
          impressions?: number | null
          likes?: number | null
          media_id: string
          organization_id: string
          parser_version?: string | null
          period?: string
          raw?: Json | null
          reach?: number | null
          saves?: number | null
          shares?: number | null
          source_api_version?: string | null
          synced_at?: string | null
          updated_at?: string
          views?: number | null
        }
        Update: {
          comments?: number | null
          connection_id?: string
          created_at?: string
          end_time?: string | null
          engagement?: number | null
          id?: string
          impressions?: number | null
          likes?: number | null
          media_id?: string
          organization_id?: string
          parser_version?: string | null
          period?: string
          raw?: Json | null
          reach?: number | null
          saves?: number | null
          shares?: number | null
          source_api_version?: string | null
          synced_at?: string | null
          updated_at?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_media_insights_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_media_insights_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "meta_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_media_insights_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "vw_meta_media_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_media_insights_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_operational_routes: {
        Row: {
          connection_id: string | null
          created_at: string
          organization_id: string
          route: string
          source: string
        }
        ComputedFields: never
        Insert: {
          connection_id?: string | null
          created_at?: string
          organization_id: string
          route: string
          source: string
        }
        Update: {
          connection_id?: string | null
          created_at?: string
          organization_id?: string
          route?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_operational_routes_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_operational_routes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_sync_runs: {
        Row: {
          asset_id: string | null
          completed_at: string | null
          connection_id: string
          error_class: string | null
          error_message: string | null
          id: string
          kind: string
          mode: string | null
          organization_id: string
          parser_version: string
          source_api_version: string
          started_at: string
          stats: NonNullable<Json>
          status: string
          sync_version: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          completed_at?: string | null
          connection_id: string
          error_class?: string | null
          error_message?: string | null
          id?: string
          kind: string
          mode?: string | null
          organization_id: string
          parser_version: string
          source_api_version: string
          started_at?: string
          stats?: NonNullable<Json>
          status?: string
          sync_version: string
        }
        Update: {
          asset_id?: string | null
          completed_at?: string | null
          connection_id?: string
          error_class?: string | null
          error_message?: string | null
          id?: string
          kind?: string
          mode?: string | null
          organization_id?: string
          parser_version?: string
          source_api_version?: string
          started_at?: string
          stats?: NonNullable<Json>
          status?: string
          sync_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_sync_runs_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_sync_runs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_sync_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_sync_state: {
        Row: {
          asset_id: string
          connection_id: string
          counters: NonNullable<Json>
          created_at: string
          cursor: Json | null
          error_class: string | null
          error_message: string | null
          id: string
          kind: string
          last_synced_at: string | null
          organization_id: string
          sync_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          connection_id: string
          counters?: NonNullable<Json>
          created_at?: string
          cursor?: Json | null
          error_class?: string | null
          error_message?: string | null
          id?: string
          kind: string
          last_synced_at?: string | null
          organization_id: string
          sync_status?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          connection_id?: string
          counters?: NonNullable<Json>
          created_at?: string
          cursor?: Json | null
          error_class?: string | null
          error_message?: string | null
          id?: string
          kind?: string
          last_synced_at?: string | null
          organization_id?: string
          sync_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_sync_state_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "meta_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_sync_state_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_sync_state_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_contact_address_state: {
        Row: {
          contact_id: string
          last_event_id: string | null
          last_synced_at: string
          organization_id: string
          source_updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          last_event_id?: string | null
          last_synced_at?: string
          organization_id: string
          source_updated_at?: string | null
        }
        Update: {
          contact_id?: string
          last_event_id?: string | null
          last_synced_at?: string
          organization_id?: string
          source_updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nammux_contact_address_state_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_contact_address_state_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_integration_credentials: {
        Row: {
          created_at: string
          created_by_user_id: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          key_id: string
          organization_id: string
          rotated_from_key_id: string | null
          secret_ciphertext: string
          updated_at: string
          valid_from: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by_user_id?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_id: string
          organization_id: string
          rotated_from_key_id?: string | null
          secret_ciphertext: string
          updated_at?: string
          valid_from?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_id?: string
          organization_id?: string
          rotated_from_key_id?: string | null
          secret_ciphertext?: string
          updated_at?: string
          valid_from?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_integration_credentials_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_integration_credentials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_interview_requests: {
        Row: {
          contact_id: string | null
          created_at: string
          external_event_id: string | null
          external_process_id: string
          id: string
          opportunity_id: string
          organization_id: string
          rejection_reason: string | null
          request_key: string
          requested_end_at: string | null
          requested_start_at: string
          status: string
          thread_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          external_event_id?: string | null
          external_process_id: string
          id?: string
          opportunity_id: string
          organization_id: string
          rejection_reason?: string | null
          request_key: string
          requested_end_at?: string | null
          requested_start_at: string
          status?: string
          thread_id?: string | null
          updated_at?: string
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          external_event_id?: string | null
          external_process_id?: string
          id?: string
          opportunity_id?: string
          organization_id?: string
          rejection_reason?: string | null
          request_key?: string
          requested_end_at?: string | null
          requested_start_at?: string
          status?: string
          thread_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_interview_requests_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_interview_requests_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_interview_requests_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_interview_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_notice_rules: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          kind: string
          organization_id: string | null
          requires_approval: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          kind: string
          organization_id?: string | null
          requires_approval?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          kind?: string
          organization_id?: string | null
          requires_approval?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_notice_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_notice_templates: {
        Row: {
          created_at: string
          kind: string
          organization_id: string
          whatsapp_template_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          organization_id: string
          whatsapp_template_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          organization_id?: string
          whatsapp_template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_notice_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_notice_templates_whatsapp_template_id_fkey"
            columns: ["whatsapp_template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_notices: {
        Row: {
          approved_at: string | null
          approved_by_user_id: string | null
          attempts: number
          channel: string | null
          contact_id: string
          created_at: string
          dedup_key: string
          expires_at: string | null
          id: string
          kind: string
          last_error: string | null
          locked_at: string | null
          message_id: string | null
          next_attempt_at: string | null
          opportunity_id: string | null
          organization_id: string
          payload: Json | null
          rejected_reason: string | null
          send_at: string
          sent_at: string | null
          source_reason: string
          status: string
          status_reason: string | null
          subject_id: string
          subject_root: string | null
          subject_start_at: string | null
          subject_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by_user_id?: string | null
          attempts?: number
          channel?: string | null
          contact_id: string
          created_at?: string
          dedup_key: string
          expires_at?: string | null
          id?: string
          kind: string
          last_error?: string | null
          locked_at?: string | null
          message_id?: string | null
          next_attempt_at?: string | null
          opportunity_id?: string | null
          organization_id: string
          payload?: Json | null
          rejected_reason?: string | null
          send_at: string
          sent_at?: string | null
          source_reason?: string
          status?: string
          status_reason?: string | null
          subject_id: string
          subject_root?: string | null
          subject_start_at?: string | null
          subject_type: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by_user_id?: string | null
          attempts?: number
          channel?: string | null
          contact_id?: string
          created_at?: string
          dedup_key?: string
          expires_at?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          locked_at?: string | null
          message_id?: string | null
          next_attempt_at?: string | null
          opportunity_id?: string | null
          organization_id?: string
          payload?: Json | null
          rejected_reason?: string | null
          send_at?: string
          sent_at?: string | null
          source_reason?: string
          status?: string
          status_reason?: string | null
          subject_id?: string
          subject_root?: string | null
          subject_start_at?: string | null
          subject_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_notices_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_notices_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_notices_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_notices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_process_events: {
        Row: {
          all_day: boolean
          cancel_reason: string | null
          created_at: string
          end_at: string | null
          event_type: string
          external_event_id: string
          external_process_id: string
          id: string
          last_change: string
          last_event_id: string | null
          location: string | null
          modality: string | null
          opportunity_id: string
          organization_id: string
          previous_start_at: string | null
          removed_at: string | null
          reschedule_seq: number
          rescheduled_from_external_event_id: string | null
          root_external_event_id: string
          source_updated_at: string | null
          source_version: number
          start_at: string
          status: string
          subtype: string | null
          timezone: string
          updated_at: string
          virtual_link: string | null
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          cancel_reason?: string | null
          created_at?: string
          end_at?: string | null
          event_type: string
          external_event_id: string
          external_process_id: string
          id?: string
          last_change: string
          last_event_id?: string | null
          location?: string | null
          modality?: string | null
          opportunity_id: string
          organization_id: string
          previous_start_at?: string | null
          removed_at?: string | null
          reschedule_seq?: number
          rescheduled_from_external_event_id?: string | null
          root_external_event_id: string
          source_updated_at?: string | null
          source_version: number
          start_at: string
          status: string
          subtype?: string | null
          timezone?: string
          updated_at?: string
          virtual_link?: string | null
        }
        Update: {
          all_day?: boolean
          cancel_reason?: string | null
          created_at?: string
          end_at?: string | null
          event_type?: string
          external_event_id?: string
          external_process_id?: string
          id?: string
          last_change?: string
          last_event_id?: string | null
          location?: string | null
          modality?: string | null
          opportunity_id?: string
          organization_id?: string
          previous_start_at?: string | null
          removed_at?: string | null
          reschedule_seq?: number
          rescheduled_from_external_event_id?: string | null
          root_external_event_id?: string
          source_updated_at?: string | null
          source_version?: number
          start_at?: string
          status?: string
          subtype?: string | null
          timezone?: string
          updated_at?: string
          virtual_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nammux_process_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_process_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_process_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_process_finance: {
        Row: {
          agreed_on: string | null
          amount: number | null
          client_amount: number | null
          created_at: string
          due_date: string | null
          effective_due_date: string | null
          external_id: string
          external_process_id: string
          homologated_on: string | null
          id: string
          installments_count: number | null
          kind: string
          last_event_id: string | null
          manifestation_due_date: string | null
          number: number | null
          opportunity_id: string
          organization_id: string
          paid_on: string | null
          parent_external_id: string | null
          reversed: boolean | null
          source_version: number
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agreed_on?: string | null
          amount?: number | null
          client_amount?: number | null
          created_at?: string
          due_date?: string | null
          effective_due_date?: string | null
          external_id: string
          external_process_id: string
          homologated_on?: string | null
          id?: string
          installments_count?: number | null
          kind: string
          last_event_id?: string | null
          manifestation_due_date?: string | null
          number?: number | null
          opportunity_id: string
          organization_id: string
          paid_on?: string | null
          parent_external_id?: string | null
          reversed?: boolean | null
          source_version: number
          status?: string | null
          updated_at?: string
        }
        Update: {
          agreed_on?: string | null
          amount?: number | null
          client_amount?: number | null
          created_at?: string
          due_date?: string | null
          effective_due_date?: string | null
          external_id?: string
          external_process_id?: string
          homologated_on?: string | null
          id?: string
          installments_count?: number | null
          kind?: string
          last_event_id?: string | null
          manifestation_due_date?: string | null
          number?: number | null
          opportunity_id?: string
          organization_id?: string
          paid_on?: string | null
          parent_external_id?: string | null
          reversed?: boolean | null
          source_version?: number
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_process_finance_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_process_finance_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_process_finance_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_process_movements: {
        Row: {
          catalog_key: string
          code: number | null
          created_at: string
          external_movement_id: string
          external_process_id: string
          id: string
          last_event_id: string | null
          notify: boolean
          occurred_at: string
          opportunity_id: string
          organization_id: string
          source_version: number
          text: string
          tone: string
        }
        ComputedFields: never
        Insert: {
          catalog_key: string
          code?: number | null
          created_at?: string
          external_movement_id: string
          external_process_id: string
          id?: string
          last_event_id?: string | null
          notify?: boolean
          occurred_at: string
          opportunity_id: string
          organization_id: string
          source_version: number
          text: string
          tone: string
        }
        Update: {
          catalog_key?: string
          code?: number | null
          created_at?: string
          external_movement_id?: string
          external_process_id?: string
          id?: string
          last_event_id?: string | null
          notify?: boolean
          occurred_at?: string
          opportunity_id?: string
          organization_id?: string
          source_version?: number
          text?: string
          tone?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_process_movements_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_process_movements_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_process_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_process_snapshots: {
        Row: {
          area_id: string | null
          area_name: string | null
          closed_at: string | null
          cnj: string | null
          created_at: string
          distributed_at: string | null
          external_contact_id: string | null
          external_process_id: string
          external_url: string | null
          id: string
          internal_number: string | null
          last_error: string | null
          last_event_id: string | null
          last_synced_at: string
          opportunity_id: string
          organization_id: string
          outcome_code: string | null
          outcome_name: string | null
          phase: string | null
          process_title: string | null
          responsible_name: string | null
          responsible_user_id: string | null
          situation: string
          source_updated_at: string | null
          stage_id: string | null
          stage_name: string | null
          status_change_reason: string | null
          status_changed_at: string | null
          status_changed_by_name: string | null
          status_code: string | null
          status_id: string | null
          status_name: string | null
          sync_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          area_name?: string | null
          closed_at?: string | null
          cnj?: string | null
          created_at?: string
          distributed_at?: string | null
          external_contact_id?: string | null
          external_process_id: string
          external_url?: string | null
          id?: string
          internal_number?: string | null
          last_error?: string | null
          last_event_id?: string | null
          last_synced_at?: string
          opportunity_id: string
          organization_id: string
          outcome_code?: string | null
          outcome_name?: string | null
          phase?: string | null
          process_title?: string | null
          responsible_name?: string | null
          responsible_user_id?: string | null
          situation?: string
          source_updated_at?: string | null
          stage_id?: string | null
          stage_name?: string | null
          status_change_reason?: string | null
          status_changed_at?: string | null
          status_changed_by_name?: string | null
          status_code?: string | null
          status_id?: string | null
          status_name?: string | null
          sync_status?: string
          updated_at?: string
        }
        Update: {
          area_id?: string | null
          area_name?: string | null
          closed_at?: string | null
          cnj?: string | null
          created_at?: string
          distributed_at?: string | null
          external_contact_id?: string | null
          external_process_id?: string
          external_url?: string | null
          id?: string
          internal_number?: string | null
          last_error?: string | null
          last_event_id?: string | null
          last_synced_at?: string
          opportunity_id?: string
          organization_id?: string
          outcome_code?: string | null
          outcome_name?: string | null
          phase?: string | null
          process_title?: string | null
          responsible_name?: string | null
          responsible_user_id?: string | null
          situation?: string
          source_updated_at?: string | null
          stage_id?: string | null
          stage_name?: string | null
          status_change_reason?: string | null
          status_changed_at?: string | null
          status_changed_by_name?: string | null
          status_code?: string | null
          status_id?: string | null
          status_name?: string | null
          sync_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nammux_process_snapshots_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_process_snapshots_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_process_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nammux_sync_events: {
        Row: {
          created_at: string
          direction: string
          error: string | null
          event_type: string
          external_event_id: string
          id: string
          occurred_at: string | null
          opportunity_id: string | null
          organization_id: string
          status: string
          summary: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction: string
          error?: string | null
          event_type: string
          external_event_id: string
          id?: string
          occurred_at?: string | null
          opportunity_id?: string | null
          organization_id: string
          status: string
          summary?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          direction?: string
          error?: string | null
          event_type?: string
          external_event_id?: string
          id?: string
          occurred_at?: string | null
          opportunity_id?: string | null
          organization_id?: string
          status?: string
          summary?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "nammux_sync_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nammux_sync_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "nammux_sync_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_follows: {
        Row: {
          created_at: string
          follower_user_id: string
          id: string
          organization_id: string
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_user_id: string
          id?: string
          organization_id: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          created_at?: string
          follower_user_id?: string
          id?: string
          organization_id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_follows_follower_user_id_fkey"
            columns: ["follower_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_follows_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          enabled: boolean
          organization_id: string
          type_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled: boolean
          organization_id: string
          type_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          organization_id?: string
          type_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_type_key_fkey"
            columns: ["type_key"]
            isOneToOne: false
            referencedRelation: "notification_types"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_types: {
        Row: {
          audience: string
          codes: string[]
          default_enabled: boolean
          description: string | null
          followable: boolean
          group_key: string
          key: string
          label: string
          module_key: string | null
          module_label: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          audience?: string
          codes: string[]
          default_enabled: boolean
          description?: string | null
          followable?: boolean
          group_key: string
          key: string
          label: string
          module_key?: string | null
          module_label?: string | null
          sort_order: number
        }
        Update: {
          audience?: string
          codes?: string[]
          default_enabled?: boolean
          description?: string | null
          followable?: boolean
          group_key?: string
          key?: string
          label?: string
          module_key?: string | null
          module_label?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      notifications: {
        Row: {
          about_user_id: string | null
          body: string | null
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          organization_id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          about_user_id?: string | null
          body?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          organization_id: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          about_user_id?: string | null
          body?: string | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          organization_id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          amount: number | null
          attribution_data: Json | null
          attribution_locked_at: string | null
          close_date: string | null
          company_id: string | null
          contact_id: string | null
          created_at: string | null
          created_by: string | null
          currency: string | null
          deleted_at: string | null
          ghosting_risk_score: number | null
          health_score: number | null
          id: string
          is_sample: boolean | null
          lost_at: string | null
          lost_at_source: string | null
          marketing_campaign_id: string | null
          organization_id: string
          owner_user_id: string | null
          pipeline_stage_id: string
          source: string | null
          source_external_id: string | null
          status: Database["public"]["Enums"]["opportunity_status"] | null
          title: string
          updated_at: string | null
          updated_by: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          won_at: string | null
          won_at_source: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          attribution_data?: Json | null
          attribution_locked_at?: string | null
          close_date?: string | null
          company_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          deleted_at?: string | null
          ghosting_risk_score?: number | null
          health_score?: number | null
          id?: string
          is_sample?: boolean | null
          lost_at?: string | null
          lost_at_source?: string | null
          marketing_campaign_id?: string | null
          organization_id: string
          owner_user_id?: string | null
          pipeline_stage_id: string
          source?: string | null
          source_external_id?: string | null
          status?: Database["public"]["Enums"]["opportunity_status"] | null
          title: string
          updated_at?: string | null
          updated_by?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          won_at?: string | null
          won_at_source?: string | null
        }
        Update: {
          amount?: number | null
          attribution_data?: Json | null
          attribution_locked_at?: string | null
          close_date?: string | null
          company_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          deleted_at?: string | null
          ghosting_risk_score?: number | null
          health_score?: number | null
          id?: string
          is_sample?: boolean | null
          lost_at?: string | null
          lost_at_source?: string | null
          marketing_campaign_id?: string | null
          organization_id?: string
          owner_user_id?: string | null
          pipeline_stage_id?: string
          source?: string | null
          source_external_id?: string | null
          status?: Database["public"]["Enums"]["opportunity_status"] | null
          title?: string
          updated_at?: string | null
          updated_by?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          won_at?: string | null
          won_at_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_ad_performance"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "opportunities_marketing_campaign_id_fkey"
            columns: ["marketing_campaign_id"]
            isOneToOne: false
            referencedRelation: "vw_marketing_funnel"
            referencedColumns: ["marketing_campaign_id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_pipeline_stage_id_fkey"
            columns: ["pipeline_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities_status_backup_20260512: {
        Row: {
          backed_up_at: string | null
          close_date: string | null
          id: string | null
          organization_id: string | null
          pipeline_stage_id: string | null
          status: Database["public"]["Enums"]["opportunity_status"] | null
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string | null
          close_date?: string | null
          id?: string | null
          organization_id?: string | null
          pipeline_stage_id?: string | null
          status?: Database["public"]["Enums"]["opportunity_status"] | null
        }
        Update: {
          backed_up_at?: string | null
          close_date?: string | null
          id?: string | null
          organization_id?: string | null
          pipeline_stage_id?: string | null
          status?: Database["public"]["Enums"]["opportunity_status"] | null
        }
        Relationships: []
      }
      opportunity_behavior_snapshot: {
        Row: {
          asked_deadline: boolean
          asked_price: boolean
          audios_inbound: number
          audios_outbound: number
          avg_lead_response_seconds: number | null
          avg_seller_response_seconds: number | null
          buying_signals_count: number
          contact_id: string | null
          days_to_close: number | null
          days_to_ghost: number | null
          documents_sent: number
          final_status: string | null
          first_response_seconds: number | null
          ghosted_after_stage: string | null
          hours_distribution: NonNullable<Json>
          last_inbound_at: string | null
          last_outbound_at: string | null
          lost_at: string | null
          lost_reason: string | null
          objections_count: number
          opportunity_id: string
          organization_id: string
          sent_documents: boolean
          total_messages_inbound: number
          total_messages_outbound: number
          updated_at: string
          user_id: string | null
          won_at: string | null
        }
        ComputedFields: never
        Insert: {
          asked_deadline?: boolean
          asked_price?: boolean
          audios_inbound?: number
          audios_outbound?: number
          avg_lead_response_seconds?: number | null
          avg_seller_response_seconds?: number | null
          buying_signals_count?: number
          contact_id?: string | null
          days_to_close?: number | null
          days_to_ghost?: number | null
          documents_sent?: number
          final_status?: string | null
          first_response_seconds?: number | null
          ghosted_after_stage?: string | null
          hours_distribution?: NonNullable<Json>
          last_inbound_at?: string | null
          last_outbound_at?: string | null
          lost_at?: string | null
          lost_reason?: string | null
          objections_count?: number
          opportunity_id: string
          organization_id: string
          sent_documents?: boolean
          total_messages_inbound?: number
          total_messages_outbound?: number
          updated_at?: string
          user_id?: string | null
          won_at?: string | null
        }
        Update: {
          asked_deadline?: boolean
          asked_price?: boolean
          audios_inbound?: number
          audios_outbound?: number
          avg_lead_response_seconds?: number | null
          avg_seller_response_seconds?: number | null
          buying_signals_count?: number
          contact_id?: string | null
          days_to_close?: number | null
          days_to_ghost?: number | null
          documents_sent?: number
          final_status?: string | null
          first_response_seconds?: number | null
          ghosted_after_stage?: string | null
          hours_distribution?: NonNullable<Json>
          last_inbound_at?: string | null
          last_outbound_at?: string | null
          lost_at?: string | null
          lost_reason?: string | null
          objections_count?: number
          opportunity_id?: string
          organization_id?: string
          sent_documents?: boolean
          total_messages_inbound?: number
          total_messages_outbound?: number
          updated_at?: string
          user_id?: string | null
          won_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_behavior_snapshot_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_behavior_snapshot_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
        ]
      }
      opportunity_close_attempts: {
        Row: {
          actor_user_id: string | null
          created_at: string
          evaluation: NonNullable<Json>
          fallback_used: boolean
          id: string
          opportunity_id: string
          organization_id: string
          override_reason: string | null
          policy_version: number
          result: string
          source: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          evaluation?: NonNullable<Json>
          fallback_used?: boolean
          id?: string
          opportunity_id: string
          organization_id: string
          override_reason?: string | null
          policy_version: number
          result: string
          source?: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          evaluation?: NonNullable<Json>
          fallback_used?: boolean
          id?: string
          opportunity_id?: string
          organization_id?: string
          override_reason?: string | null
          policy_version?: number
          result?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_close_attempts_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_close_attempts_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_close_attempts_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "opportunity_close_attempts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_close_policies: {
        Row: {
          control_reopen: boolean
          created_at: string
          created_by: string | null
          document_rules: NonNullable<Json>
          mode: string
          organization_id: string
          require_complete_address: boolean
          require_cpf_verified: boolean
          require_process_classification: boolean
          required_contact_custom_field_ids: string[]
          required_contact_fields: string[]
          required_opportunity_custom_field_ids: string[]
          required_opportunity_fields: string[]
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          control_reopen?: boolean
          created_at?: string
          created_by?: string | null
          document_rules?: NonNullable<Json>
          mode?: string
          organization_id: string
          require_complete_address?: boolean
          require_cpf_verified?: boolean
          require_process_classification?: boolean
          required_contact_custom_field_ids?: string[]
          required_contact_fields?: string[]
          required_opportunity_custom_field_ids?: string[]
          required_opportunity_fields?: string[]
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          control_reopen?: boolean
          created_at?: string
          created_by?: string | null
          document_rules?: NonNullable<Json>
          mode?: string
          organization_id?: string
          require_complete_address?: boolean
          require_cpf_verified?: boolean
          require_process_classification?: boolean
          required_contact_custom_field_ids?: string[]
          required_contact_fields?: string[]
          required_opportunity_custom_field_ids?: string[]
          required_opportunity_fields?: string[]
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_close_policies_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_close_policies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_close_policies_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_close_snapshots: {
        Row: {
          closed_at: string
          contact_id: string | null
          created_at: string
          documents: NonNullable<Json>
          evaluation: NonNullable<Json>
          mode: string | null
          opportunity_id: string
          organization_id: string
          policy_version: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string
          contact_id?: string | null
          created_at?: string
          documents?: NonNullable<Json>
          evaluation: NonNullable<Json>
          mode?: string | null
          opportunity_id: string
          organization_id: string
          policy_version?: number | null
          updated_at?: string
        }
        Update: {
          closed_at?: string
          contact_id?: string | null
          created_at?: string
          documents?: NonNullable<Json>
          evaluation?: NonNullable<Json>
          mode?: string | null
          opportunity_id?: string
          organization_id?: string
          policy_version?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_close_snapshots_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_close_snapshots_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
        ]
      }
      opportunity_commissions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          note: string | null
          opportunity_id: string
          organization_id: string
          source_id: string | null
          source_type: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          note?: string | null
          opportunity_id: string
          organization_id: string
          source_id?: string | null
          source_type: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          note?: string | null
          opportunity_id?: string
          organization_id?: string
          source_id?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_commissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_commissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_companies: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          opportunity_id: string
          organization_id: string
          role_code: string
          source: string
          source_document_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          opportunity_id: string
          organization_id: string
          role_code: string
          source?: string
          source_document_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          opportunity_id?: string
          organization_id?: string
          role_code?: string
          source?: string
          source_document_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_companies_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_companies_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "opportunity_companies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_company_roles: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          is_counterparty: boolean
          is_default: boolean
          name: string
          organization_id: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_counterparty?: boolean
          is_default?: boolean
          name: string
          organization_id?: string | null
          sort_order?: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_counterparty?: boolean
          is_default?: boolean
          name?: string
          organization_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_company_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_code_counters: {
        Row: {
          last_value: number
          organization_id: string
          scope: string
        }
        ComputedFields: never
        Insert: {
          last_value?: number
          organization_id: string
          scope: string
        }
        Update: {
          last_value?: number
          organization_id?: string
          scope?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_code_counters_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_corrections: {
        Row: {
          corrected_at: string
          corrected_by: string | null
          id: string
          loss_id: string
          new_description: string | null
          new_detail_code: string | null
          new_detail_id: string | null
          new_reason_code: string | null
          new_reason_id: string | null
          old_description: string | null
          old_detail_code: string | null
          old_detail_id: string | null
          old_reason_code: string | null
          old_reason_id: string | null
          opportunity_id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          corrected_at?: string
          corrected_by?: string | null
          id?: string
          loss_id: string
          new_description?: string | null
          new_detail_code?: string | null
          new_detail_id?: string | null
          new_reason_code?: string | null
          new_reason_id?: string | null
          old_description?: string | null
          old_detail_code?: string | null
          old_detail_id?: string | null
          old_reason_code?: string | null
          old_reason_id?: string | null
          opportunity_id: string
          organization_id: string
        }
        Update: {
          corrected_at?: string
          corrected_by?: string | null
          id?: string
          loss_id?: string
          new_description?: string | null
          new_detail_code?: string | null
          new_detail_id?: string | null
          new_reason_code?: string | null
          new_reason_id?: string | null
          old_description?: string | null
          old_detail_code?: string | null
          old_detail_id?: string | null
          old_reason_code?: string | null
          old_reason_id?: string | null
          opportunity_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_corrections_corrected_by_fkey"
            columns: ["corrected_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_corrections_loss_id_fkey"
            columns: ["loss_id"]
            isOneToOne: false
            referencedRelation: "opportunity_losses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_corrections_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_corrections_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "opportunity_loss_corrections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_reason_details: {
        Row: {
          automation_only: boolean
          code: string
          created_at: string
          created_by: string | null
          help_text: string | null
          id: string
          is_active: boolean
          name: string
          order_index: number
          organization_id: string
          reason_id: string
          requires_description: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          automation_only?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          help_text?: string | null
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          organization_id: string
          reason_id: string
          requires_description?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          automation_only?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          help_text?: string | null
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          organization_id?: string
          reason_id?: string
          requires_description?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_reason_details_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_reason_details_reason_id_organization_id_fkey"
            columns: ["reason_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reasons"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "opportunity_loss_reason_details_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_reasons: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          order_index: number
          organization_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          organization_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_reasons_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_reasons_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_reasons_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_settings: {
        Row: {
          ai_suggest: boolean
          close_conversation: string
          created_at: string
          created_by: string | null
          detail_mode: string
          organization_id: string
          reason_required: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ai_suggest?: boolean
          close_conversation?: string
          created_at?: string
          created_by?: string | null
          detail_mode?: string
          organization_id: string
          reason_required?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ai_suggest?: boolean
          close_conversation?: string
          created_at?: string
          created_by?: string | null
          detail_mode?: string
          organization_id?: string
          reason_required?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_settings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_stage_rules: {
        Row: {
          created_at: string
          created_by: string | null
          detail_id: string
          id: string
          organization_id: string
          stage_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          detail_id: string
          id?: string
          organization_id: string
          stage_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          detail_id?: string
          id?: string
          organization_id?: string
          stage_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_stage_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_stage_rules_detail_fkey"
            columns: ["detail_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reason_details"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "opportunity_loss_stage_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_stage_rules_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: true
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_stage_rules_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_loss_suggestions: {
        Row: {
          confidence: number | null
          created_at: string
          detail_id: string | null
          evidence: string | null
          id: string
          loss_id: string | null
          matched_detail: boolean | null
          matched_reason: boolean | null
          messages_read: number
          model: string | null
          opportunity_id: string
          organization_id: string
          reason_id: string | null
          requested_by: string | null
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          detail_id?: string | null
          evidence?: string | null
          id?: string
          loss_id?: string | null
          matched_detail?: boolean | null
          matched_reason?: boolean | null
          messages_read?: number
          model?: string | null
          opportunity_id: string
          organization_id: string
          reason_id?: string | null
          requested_by?: string | null
        }
        Update: {
          confidence?: number | null
          created_at?: string
          detail_id?: string | null
          evidence?: string | null
          id?: string
          loss_id?: string | null
          matched_detail?: boolean | null
          matched_reason?: boolean | null
          messages_read?: number
          model?: string | null
          opportunity_id?: string
          organization_id?: string
          reason_id?: string | null
          requested_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_loss_suggestions_detail_id_fkey"
            columns: ["detail_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reason_details"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_suggestions_loss_id_fkey"
            columns: ["loss_id"]
            isOneToOne: false
            referencedRelation: "opportunity_losses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_suggestions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_suggestions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "opportunity_loss_suggestions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_suggestions_reason_id_fkey"
            columns: ["reason_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_loss_suggestions_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_losses: {
        Row: {
          actor_type: string
          actor_user_id: string | null
          automation_ref: string | null
          close_date: string | null
          created_at: string
          description: string | null
          detail_code: string | null
          detail_id: string | null
          id: string
          lost_at: string
          opportunity_id: string
          organization_id: string
          reason_code: string | null
          reason_id: string | null
          reopened_at: string | null
          reopened_by: string | null
          reopened_to_stage_id: string | null
          source: string
          stage_id_at_loss: string | null
        }
        ComputedFields: never
        Insert: {
          actor_type?: string
          actor_user_id?: string | null
          automation_ref?: string | null
          close_date?: string | null
          created_at?: string
          description?: string | null
          detail_code?: string | null
          detail_id?: string | null
          id?: string
          lost_at?: string
          opportunity_id: string
          organization_id: string
          reason_code?: string | null
          reason_id?: string | null
          reopened_at?: string | null
          reopened_by?: string | null
          reopened_to_stage_id?: string | null
          source?: string
          stage_id_at_loss?: string | null
        }
        Update: {
          actor_type?: string
          actor_user_id?: string | null
          automation_ref?: string | null
          close_date?: string | null
          created_at?: string
          description?: string | null
          detail_code?: string | null
          detail_id?: string | null
          id?: string
          lost_at?: string
          opportunity_id?: string
          organization_id?: string
          reason_code?: string | null
          reason_id?: string | null
          reopened_at?: string | null
          reopened_by?: string | null
          reopened_to_stage_id?: string | null
          source?: string
          stage_id_at_loss?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_losses_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_losses_detail_id_organization_id_fkey"
            columns: ["detail_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reason_details"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "opportunity_losses_detail_id_reason_id_fkey"
            columns: ["detail_id", "reason_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reason_details"
            referencedColumns: ["id", "reason_id"]
          },
          {
            foreignKeyName: "opportunity_losses_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_losses_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "opportunity_losses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_losses_reason_id_organization_id_fkey"
            columns: ["reason_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "opportunity_loss_reasons"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "opportunity_losses_reopened_by_fkey"
            columns: ["reopened_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_losses_reopened_to_stage_id_fkey"
            columns: ["reopened_to_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_losses_stage_id_at_loss_fkey"
            columns: ["stage_id_at_loss"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_api_keys: {
        Row: {
          api_key: string
          created_at: string | null
          created_by_user_id: string | null
          id: string
          is_active: boolean | null
          last_used_at: string | null
          name: string
          organization_id: string
          scopes: string[] | null
        }
        ComputedFields: never
        Insert: {
          api_key: string
          created_at?: string | null
          created_by_user_id?: string | null
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          name?: string
          organization_id: string
          scopes?: string[] | null
        }
        Update: {
          api_key?: string
          created_at?: string | null
          created_by_user_id?: string | null
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          name?: string
          organization_id?: string
          scopes?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_api_keys_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_cadence_settings: {
        Row: {
          daily_send_limit: number
          organization_id: string
          paused: boolean
          send_windows: NonNullable<Json>
          timezone: string | null
          updated_at: string
          updated_by: string | null
          weekly_marketing_limit: number
        }
        ComputedFields: never
        Insert: {
          daily_send_limit?: number
          organization_id: string
          paused?: boolean
          send_windows?: NonNullable<Json>
          timezone?: string | null
          updated_at?: string
          updated_by?: string | null
          weekly_marketing_limit?: number
        }
        Update: {
          daily_send_limit?: number
          organization_id?: string
          paused?: boolean
          send_windows?: NonNullable<Json>
          timezone?: string | null
          updated_at?: string
          updated_by?: string | null
          weekly_marketing_limit?: number
        }
        Relationships: [
          {
            foreignKeyName: "organization_cadence_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_document_types: {
        Row: {
          created_at: string
          document_type_id: string
          is_enabled: boolean
          organization_id: string
          sort_order: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_type_id: string
          is_enabled?: boolean
          organization_id: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          document_type_id?: string
          is_enabled?: boolean
          organization_id?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_document_types_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_document_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_email_secrets: {
        Row: {
          api_key_encrypted: string | null
          auth_type: string
          oauth_access_encrypted: string | null
          oauth_expires_at: string | null
          oauth_refresh_encrypted: string | null
          organization_id: string
          refresh_lock_until: string | null
          updated_at: string
          webhook_secret_encrypted: string | null
          webhook_token: string
        }
        ComputedFields: never
        Insert: {
          api_key_encrypted?: string | null
          auth_type?: string
          oauth_access_encrypted?: string | null
          oauth_expires_at?: string | null
          oauth_refresh_encrypted?: string | null
          organization_id: string
          refresh_lock_until?: string | null
          updated_at?: string
          webhook_secret_encrypted?: string | null
          webhook_token?: string
        }
        Update: {
          api_key_encrypted?: string | null
          auth_type?: string
          oauth_access_encrypted?: string | null
          oauth_expires_at?: string | null
          oauth_refresh_encrypted?: string | null
          organization_id?: string
          refresh_lock_until?: string | null
          updated_at?: string
          webhook_secret_encrypted?: string | null
          webhook_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_email_secrets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_email_settings: {
        Row: {
          auth_method: string | null
          brand_color: string | null
          connected_at: string | null
          domain_id: string | null
          domain_name: string | null
          domain_status: string | null
          footer_text: string | null
          from_email: string | null
          from_name: string | null
          inbound_address: string | null
          inbound_enabled: boolean
          key_last4: string | null
          last_error: string | null
          logo_url: string | null
          organization_id: string
          provider: string
          reply_to: string | null
          status: string
          updated_at: string
          updated_by: string | null
          webhook_id: string | null
        }
        ComputedFields: never
        Insert: {
          auth_method?: string | null
          brand_color?: string | null
          connected_at?: string | null
          domain_id?: string | null
          domain_name?: string | null
          domain_status?: string | null
          footer_text?: string | null
          from_email?: string | null
          from_name?: string | null
          inbound_address?: string | null
          inbound_enabled?: boolean
          key_last4?: string | null
          last_error?: string | null
          logo_url?: string | null
          organization_id: string
          provider?: string
          reply_to?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          webhook_id?: string | null
        }
        Update: {
          auth_method?: string | null
          brand_color?: string | null
          connected_at?: string | null
          domain_id?: string | null
          domain_name?: string | null
          domain_status?: string | null
          footer_text?: string | null
          from_email?: string | null
          from_name?: string | null
          inbound_address?: string | null
          inbound_enabled?: boolean
          key_last4?: string | null
          last_error?: string | null
          logo_url?: string | null
          organization_id?: string
          provider?: string
          reply_to?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_email_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_integrations: {
        Row: {
          config_values: Json | null
          connected_account: Json | null
          connected_at: string | null
          connected_by_user_id: string | null
          created_at: string | null
          display_name: string | null
          id: string
          integration_id: string | null
          is_enabled: boolean | null
          meta_connection_id: string | null
          meta_credentials_id: string | null
          meta_waba_id: string | null
          organization_id: string | null
          secret_payload: Json | null
          updated_at: string | null
          whatsapp_inbound_settings: Json | null
        }
        ComputedFields: never
        Insert: {
          config_values?: Json | null
          connected_account?: Json | null
          connected_at?: string | null
          connected_by_user_id?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          integration_id?: string | null
          is_enabled?: boolean | null
          meta_connection_id?: string | null
          meta_credentials_id?: string | null
          meta_waba_id?: string | null
          organization_id?: string | null
          secret_payload?: Json | null
          updated_at?: string | null
          whatsapp_inbound_settings?: Json | null
        }
        Update: {
          config_values?: Json | null
          connected_account?: Json | null
          connected_at?: string | null
          connected_by_user_id?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          integration_id?: string | null
          is_enabled?: boolean | null
          meta_connection_id?: string | null
          meta_credentials_id?: string | null
          meta_waba_id?: string | null
          organization_id?: string | null
          secret_payload?: Json | null
          updated_at?: string | null
          whatsapp_inbound_settings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_integrations_connected_by_user_id_fkey"
            columns: ["connected_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_integrations_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "admin_integrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_integrations_meta_connection_id_fkey"
            columns: ["meta_connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_integrations_meta_credentials_id_fkey"
            columns: ["meta_credentials_id"]
            isOneToOne: false
            referencedRelation: "meta_app_credentials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_phone_number_users: {
        Row: {
          can_originate_calls: boolean
          can_receive_calls: boolean
          created_at: string
          id: string
          last_offered_at: string | null
          organization_id: string
          phone_number_id: string
          priority: number
          recording_enabled: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_originate_calls?: boolean
          can_receive_calls?: boolean
          created_at?: string
          id?: string
          last_offered_at?: string | null
          organization_id: string
          phone_number_id: string
          priority?: number
          recording_enabled?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          can_originate_calls?: boolean
          can_receive_calls?: boolean
          created_at?: string
          id?: string
          last_offered_at?: string | null
          organization_id?: string
          phone_number_id?: string
          priority?: number
          recording_enabled?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_phone_number_users_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_phone_number_users_phone_number_id_fkey"
            columns: ["phone_number_id"]
            isOneToOne: false
            referencedRelation: "organization_phone_numbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_phone_number_users_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_phone_numbers: {
        Row: {
          address_sid: string | null
          assigned_user_id: string | null
          business_hours: NonNullable<Json>
          capabilities: NonNullable<Json>
          created_at: string | null
          fallback_action: string
          fallback_message: string
          friendly_name: string | null
          hold_message: string
          id: string
          inbound_settings: Json | null
          is_active: boolean
          is_default_outbound: boolean
          is_primary: boolean | null
          iso_country: string | null
          last_synced_at: string | null
          max_attempts: number
          missed_call_owner_user_id: string | null
          number_kind: string | null
          number_type: string
          organization_id: string
          organization_integration_id: string | null
          phone_number: string
          provider: string
          provider_number_id: string | null
          recording_enabled: boolean
          regulatory_bundle_sid: string | null
          ring_strategy: string
          ring_timeout_seconds: number | null
          ring_users: string[] | null
          sync_status: string
          timezone: string | null
          twilio_phone_sid: string | null
          updated_at: string | null
          voicemail_enabled: boolean | null
          voicemail_greeting: string | null
        }
        ComputedFields: never
        Insert: {
          address_sid?: string | null
          assigned_user_id?: string | null
          business_hours?: NonNullable<Json>
          capabilities?: NonNullable<Json>
          created_at?: string | null
          fallback_action?: string
          fallback_message?: string
          friendly_name?: string | null
          hold_message?: string
          id?: string
          inbound_settings?: Json | null
          is_active?: boolean
          is_default_outbound?: boolean
          is_primary?: boolean | null
          iso_country?: string | null
          last_synced_at?: string | null
          max_attempts?: number
          missed_call_owner_user_id?: string | null
          number_kind?: string | null
          number_type?: string
          organization_id: string
          organization_integration_id?: string | null
          phone_number: string
          provider?: string
          provider_number_id?: string | null
          recording_enabled?: boolean
          regulatory_bundle_sid?: string | null
          ring_strategy?: string
          ring_timeout_seconds?: number | null
          ring_users?: string[] | null
          sync_status?: string
          timezone?: string | null
          twilio_phone_sid?: string | null
          updated_at?: string | null
          voicemail_enabled?: boolean | null
          voicemail_greeting?: string | null
        }
        Update: {
          address_sid?: string | null
          assigned_user_id?: string | null
          business_hours?: NonNullable<Json>
          capabilities?: NonNullable<Json>
          created_at?: string | null
          fallback_action?: string
          fallback_message?: string
          friendly_name?: string | null
          hold_message?: string
          id?: string
          inbound_settings?: Json | null
          is_active?: boolean
          is_default_outbound?: boolean
          is_primary?: boolean | null
          iso_country?: string | null
          last_synced_at?: string | null
          max_attempts?: number
          missed_call_owner_user_id?: string | null
          number_kind?: string | null
          number_type?: string
          organization_id?: string
          organization_integration_id?: string | null
          phone_number?: string
          provider?: string
          provider_number_id?: string | null
          recording_enabled?: boolean
          regulatory_bundle_sid?: string | null
          ring_strategy?: string
          ring_timeout_seconds?: number | null
          ring_users?: string[] | null
          sync_status?: string
          timezone?: string | null
          twilio_phone_sid?: string | null
          updated_at?: string | null
          voicemail_enabled?: boolean | null
          voicemail_greeting?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_phone_numbers_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_phone_numbers_missed_call_owner_user_id_fkey"
            columns: ["missed_call_owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_phone_numbers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_phone_numbers_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_usage_metrics: {
        Row: {
          actions_last_30_days: number | null
          actions_last_7_days: number | null
          calculated_at: string | null
          id: string
          last_user_activity_at: string | null
          organization_id: string
          storage_used_bytes: number | null
          total_contacts: number | null
          total_opportunities: number | null
          total_tasks: number | null
        }
        ComputedFields: never
        Insert: {
          actions_last_30_days?: number | null
          actions_last_7_days?: number | null
          calculated_at?: string | null
          id?: string
          last_user_activity_at?: string | null
          organization_id: string
          storage_used_bytes?: number | null
          total_contacts?: number | null
          total_opportunities?: number | null
          total_tasks?: number | null
        }
        Update: {
          actions_last_30_days?: number | null
          actions_last_7_days?: number | null
          calculated_at?: string | null
          id?: string
          last_user_activity_at?: string | null
          organization_id?: string
          storage_used_bytes?: number | null
          total_contacts?: number | null
          total_opportunities?: number | null
          total_tasks?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_usage_metrics_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_widget_screens: {
        Row: {
          created_at: string
          id: string
          is_enabled: boolean
          open_mode: string
          organization_id: string
          screen: string
          updated_at: string
          widget_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          open_mode?: string
          organization_id: string
          screen: string
          updated_at?: string
          widget_key: string
        }
        Update: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          open_mode?: string
          organization_id?: string
          screen?: string
          updated_at?: string
          widget_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_widget_screens_widget_fk"
            columns: ["organization_id", "widget_key"]
            isOneToOne: false
            referencedRelation: "organization_widgets"
            referencedColumns: ["organization_id", "widget_key"]
          },
        ]
      }
      organization_widgets: {
        Row: {
          created_at: string
          id: string
          is_enabled: boolean
          organization_id: string
          updated_at: string
          updated_by_user_id: string | null
          widget_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          organization_id: string
          updated_at?: string
          updated_by_user_id?: string | null
          widget_key: string
        }
        Update: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          organization_id?: string
          updated_at?: string
          updated_by_user_id?: string | null
          widget_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_widgets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_widgets_updated_by_user_id_fkey"
            columns: ["updated_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string | null
          cs_inbox_includes_service_endpoints: boolean
          cs_round_robin_enabled: boolean
          default_currency: string | null
          default_locale: string | null
          duplicate_check_mode:
            | Database["public"]["Enums"]["duplicate_check_mode"]
            | null
          duplicate_enforce_block: boolean | null
          enable_companies_module: boolean | null
          id: string
          logo_icon_url: string | null
          logo_size: number | null
          logo_url: string | null
          name: string
          onboarding_completed_at: string | null
          onboarding_step: Database["public"]["Enums"]["onboarding_step"] | null
          operating_country_code: string | null
          private_records_enabled: boolean
          round_robin_enabled: boolean
          round_robin_scope: string
          slug: string
          suspended_at: string | null
          suspended_by_admin_id: string | null
          suspended_reason: string | null
          theme_dark_mode: boolean | null
          theme_preset: string | null
          theme_primary_color: string | null
          theme_sidebar_color: string | null
          timezone: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          cs_inbox_includes_service_endpoints?: boolean
          cs_round_robin_enabled?: boolean
          default_currency?: string | null
          default_locale?: string | null
          duplicate_check_mode?:
            | Database["public"]["Enums"]["duplicate_check_mode"]
            | null
          duplicate_enforce_block?: boolean | null
          enable_companies_module?: boolean | null
          id?: string
          logo_icon_url?: string | null
          logo_size?: number | null
          logo_url?: string | null
          name: string
          onboarding_completed_at?: string | null
          onboarding_step?:
            | Database["public"]["Enums"]["onboarding_step"]
            | null
          operating_country_code?: string | null
          private_records_enabled?: boolean
          round_robin_enabled?: boolean
          round_robin_scope?: string
          slug: string
          suspended_at?: string | null
          suspended_by_admin_id?: string | null
          suspended_reason?: string | null
          theme_dark_mode?: boolean | null
          theme_preset?: string | null
          theme_primary_color?: string | null
          theme_sidebar_color?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          cs_inbox_includes_service_endpoints?: boolean
          cs_round_robin_enabled?: boolean
          default_currency?: string | null
          default_locale?: string | null
          duplicate_check_mode?:
            | Database["public"]["Enums"]["duplicate_check_mode"]
            | null
          duplicate_enforce_block?: boolean | null
          enable_companies_module?: boolean | null
          id?: string
          logo_icon_url?: string | null
          logo_size?: number | null
          logo_url?: string | null
          name?: string
          onboarding_completed_at?: string | null
          onboarding_step?:
            | Database["public"]["Enums"]["onboarding_step"]
            | null
          operating_country_code?: string | null
          private_records_enabled?: boolean
          round_robin_enabled?: boolean
          round_robin_scope?: string
          slug?: string
          suspended_at?: string | null
          suspended_by_admin_id?: string | null
          suspended_reason?: string | null
          theme_dark_mode?: boolean | null
          theme_preset?: string | null
          theme_primary_color?: string | null
          theme_sidebar_color?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_suspended_by_admin_id_fkey"
            columns: ["suspended_by_admin_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      outbox_system_heartbeats: {
        Row: {
          component: string
          last_detail: Json | null
          last_run_at: string
        }
        ComputedFields: never
        Insert: {
          component: string
          last_detail?: Json | null
          last_run_at?: string
        }
        Update: {
          component?: string
          last_detail?: Json | null
          last_run_at?: string
        }
        Relationships: []
      }
      permission_profiles: {
        Row: {
          created_at: string | null
          id: string
          is_system: boolean
          name: string
          organization_id: string
          permissions: Json | null
          permissions_v2: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          permissions?: Json | null
          permissions_v2?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          permissions?: Json | null
          permissions_v2?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permission_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pilot_audio_insights: {
        Row: {
          analysis: Json | null
          analysis_version: string
          created_at: string
          direction: string | null
          duration_seconds: number | null
          failure_reason: string | null
          feature_sources: Json | null
          message_id: string
          mime_type: string | null
          model: string | null
          opportunity_id: string
          organization_id: string
          size_bytes: number | null
          speaker_role: string | null
          status: string
          transcript_chars: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          analysis_version?: string
          created_at?: string
          direction?: string | null
          duration_seconds?: number | null
          failure_reason?: string | null
          feature_sources?: Json | null
          message_id: string
          mime_type?: string | null
          model?: string | null
          opportunity_id: string
          organization_id: string
          size_bytes?: number | null
          speaker_role?: string | null
          status?: string
          transcript_chars?: number | null
          updated_at?: string
        }
        Update: {
          analysis?: Json | null
          analysis_version?: string
          created_at?: string
          direction?: string | null
          duration_seconds?: number | null
          failure_reason?: string | null
          feature_sources?: Json | null
          message_id?: string
          mime_type?: string | null
          model?: string | null
          opportunity_id?: string
          organization_id?: string
          size_bytes?: number | null
          speaker_role?: string | null
          status?: string
          transcript_chars?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pilot_audio_insights_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      pilot_journey_analyses: {
        Row: {
          analysis: Json | null
          analysis_version: string
          cohort: string | null
          confidence: string | null
          created_at: string
          evidence_audio_ids: string[] | null
          evidence_message_ids: string[] | null
          failure_reason: string | null
          model: string | null
          opportunity_id: string
          organization_id: string
          status: string
          tokens_used: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          analysis_version?: string
          cohort?: string | null
          confidence?: string | null
          created_at?: string
          evidence_audio_ids?: string[] | null
          evidence_message_ids?: string[] | null
          failure_reason?: string | null
          model?: string | null
          opportunity_id: string
          organization_id: string
          status?: string
          tokens_used?: number | null
          updated_at?: string
        }
        Update: {
          analysis?: Json | null
          analysis_version?: string
          cohort?: string | null
          confidence?: string | null
          created_at?: string
          evidence_audio_ids?: string[] | null
          evidence_message_ids?: string[] | null
          failure_reason?: string | null
          model?: string | null
          opportunity_id?: string
          organization_id?: string
          status?: string
          tokens_used?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pilot_journey_analyses_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pilot_journey_analyses_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
        ]
      }
      pilot_journeys: {
        Row: {
          cohort: string
          opportunity_id: string
          organization_id: string
          owner_user_id: string | null
          selected_at: string
          selection_criteria: Json | null
        }
        ComputedFields: never
        Insert: {
          cohort: string
          opportunity_id: string
          organization_id: string
          owner_user_id?: string | null
          selected_at?: string
          selection_criteria?: Json | null
        }
        Update: {
          cohort?: string
          opportunity_id?: string
          organization_id?: string
          owner_user_id?: string | null
          selected_at?: string
          selection_criteria?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "pilot_journeys_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pilot_journeys_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "pilot_journeys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stages: {
        Row: {
          created_at: string | null
          id: string
          name: string
          order_index: number
          organization_id: string
          type: Database["public"]["Enums"]["pipeline_stage_type"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          order_index: number
          organization_id: string
          type?: Database["public"]["Enums"]["pipeline_stage_type"] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          order_index?: number
          organization_id?: string
          type?: Database["public"]["Enums"]["pipeline_stage_type"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      plamev_credentials: {
        Row: {
          created_at: string
          marcar_ganha_ao_pagar: boolean
          organization_id: string
          token_ciphertext: string
          token_last4: string
          updated_at: string
          updated_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          marcar_ganha_ao_pagar?: boolean
          organization_id: string
          token_ciphertext: string
          token_last4: string
          updated_at?: string
          updated_by_user_id?: string | null
        }
        Update: {
          created_at?: string
          marcar_ganha_ao_pagar?: boolean
          organization_id?: string
          token_ciphertext?: string
          token_last4?: string
          updated_at?: string
          updated_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plamev_credentials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plamev_credentials_updated_by_user_id_fkey"
            columns: ["updated_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      plamev_materials: {
        Row: {
          ativo: boolean
          conteudo_md: string | null
          created_at: string
          created_by_auth_user_id: string | null
          descricao: string
          id: string
          md_erro: string | null
          md_gerado_em: string | null
          md_revisado_em: string | null
          md_revisado_por_auth_user_id: string | null
          md_status: string
          mime_type: string
          ordem: number
          removido_em: string | null
          removido_por_auth_user_id: string | null
          storage_path: string
          tamanho_bytes: number
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo_md?: string | null
          created_at?: string
          created_by_auth_user_id?: string | null
          descricao?: string
          id?: string
          md_erro?: string | null
          md_gerado_em?: string | null
          md_revisado_em?: string | null
          md_revisado_por_auth_user_id?: string | null
          md_status?: string
          mime_type: string
          ordem?: number
          removido_em?: string | null
          removido_por_auth_user_id?: string | null
          storage_path: string
          tamanho_bytes: number
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          conteudo_md?: string | null
          created_at?: string
          created_by_auth_user_id?: string | null
          descricao?: string
          id?: string
          md_erro?: string | null
          md_gerado_em?: string | null
          md_revisado_em?: string | null
          md_revisado_por_auth_user_id?: string | null
          md_status?: string
          mime_type?: string
          ordem?: number
          removido_em?: string | null
          removido_por_auth_user_id?: string | null
          storage_path?: string
          tamanho_bytes?: number
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      plamev_quotes: {
        Row: {
          adesao_paga: boolean
          adesao_pago_em: string | null
          adesao_situacao: string | null
          created_at: string
          created_by_user_id: string | null
          forma_pagamento: number
          id: string
          link_pagamento: string | null
          numero_cotacao: string
          opportunity_id: string
          organization_id: string
          pagamento_registrado_em: string | null
          pets: NonNullable<Json>
          plamev_cotacao_id: string
          status_verificado_em: string | null
          valor_adesao: number
          valor_mensalidade: number
          venda_situacao: string | null
          virou_venda: boolean
        }
        ComputedFields: never
        Insert: {
          adesao_paga?: boolean
          adesao_pago_em?: string | null
          adesao_situacao?: string | null
          created_at?: string
          created_by_user_id?: string | null
          forma_pagamento: number
          id?: string
          link_pagamento?: string | null
          numero_cotacao: string
          opportunity_id: string
          organization_id: string
          pagamento_registrado_em?: string | null
          pets?: NonNullable<Json>
          plamev_cotacao_id: string
          status_verificado_em?: string | null
          valor_adesao: number
          valor_mensalidade: number
          venda_situacao?: string | null
          virou_venda?: boolean
        }
        Update: {
          adesao_paga?: boolean
          adesao_pago_em?: string | null
          adesao_situacao?: string | null
          created_at?: string
          created_by_user_id?: string | null
          forma_pagamento?: number
          id?: string
          link_pagamento?: string | null
          numero_cotacao?: string
          opportunity_id?: string
          organization_id?: string
          pagamento_registrado_em?: string | null
          pets?: NonNullable<Json>
          plamev_cotacao_id?: string
          status_verificado_em?: string | null
          valor_adesao?: number
          valor_mensalidade?: number
          venda_situacao?: string | null
          virou_venda?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "plamev_quotes_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plamev_quotes_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plamev_quotes_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "plamev_quotes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          created_at: string | null
          description: string | null
          display_name: string
          features: Json | null
          free_seats_limit: number | null
          id: string
          is_active: boolean | null
          max_contacts: number | null
          max_seats: number | null
          max_storage_mb: number | null
          name: string
          price_per_seat_monthly: number | null
          price_per_seat_yearly: number | null
          sort_order: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          display_name: string
          features?: Json | null
          free_seats_limit?: number | null
          id?: string
          is_active?: boolean | null
          max_contacts?: number | null
          max_seats?: number | null
          max_storage_mb?: number | null
          name: string
          price_per_seat_monthly?: number | null
          price_per_seat_yearly?: number | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_name?: string
          features?: Json | null
          free_seats_limit?: number | null
          id?: string
          is_active?: boolean | null
          max_contacts?: number | null
          max_seats?: number | null
          max_storage_mb?: number | null
          name?: string
          price_per_seat_monthly?: number | null
          price_per_seat_yearly?: number | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      process_classification_certification_results: {
        Row: {
          certification_id: string
          organization_id: string
          result: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          certification_id: string
          organization_id: string
          result: NonNullable<Json>
        }
        Update: {
          certification_id?: string
          organization_id?: string
          result?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "process_classification_certification_resu_certification_id_fkey"
            columns: ["certification_id"]
            isOneToOne: true
            referencedRelation: "process_classification_certifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_certification_resul_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      process_classification_certifications: {
        Row: {
          calibration_version_id: string
          certified_band: string | null
          certified_by: string | null
          certified_commission: number
          changed_fields: string[]
          classification_id: string
          created_at: string
          external_actor: string | null
          external_event_id: string | null
          final_band: string | null
          final_commission: number
          id: string
          input: NonNullable<Json>
          motor_version: string
          note: string
          opportunity_id: string
          organization_id: string
          original_band: string | null
          original_commission: number
          outcome: string
          seller_user_id: string
          source: string
          status: string
          superseded_by_id: string | null
        }
        ComputedFields: never
        Insert: {
          calibration_version_id: string
          certified_band?: string | null
          certified_by?: string | null
          certified_commission: number
          changed_fields?: string[]
          classification_id: string
          created_at?: string
          external_actor?: string | null
          external_event_id?: string | null
          final_band?: string | null
          final_commission: number
          id?: string
          input: NonNullable<Json>
          motor_version: string
          note: string
          opportunity_id: string
          organization_id: string
          original_band?: string | null
          original_commission: number
          outcome: string
          seller_user_id: string
          source?: string
          status?: string
          superseded_by_id?: string | null
        }
        Update: {
          calibration_version_id?: string
          certified_band?: string | null
          certified_by?: string | null
          certified_commission?: number
          changed_fields?: string[]
          classification_id?: string
          created_at?: string
          external_actor?: string | null
          external_event_id?: string | null
          final_band?: string | null
          final_commission?: number
          id?: string
          input?: NonNullable<Json>
          motor_version?: string
          note?: string
          opportunity_id?: string
          organization_id?: string
          original_band?: string | null
          original_commission?: number
          outcome?: string
          seller_user_id?: string
          source?: string
          status?: string
          superseded_by_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "process_classification_certificatio_calibration_version_id_fkey"
            columns: ["calibration_version_id"]
            isOneToOne: false
            referencedRelation: "classification_calibration_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_certifications_certified_by_fkey"
            columns: ["certified_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_certifications_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: false
            referencedRelation: "process_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_certifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_certifications_seller_user_id_fkey"
            columns: ["seller_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_certifications_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "process_classification_certifications"
            referencedColumns: ["id"]
          },
        ]
      }
      process_classification_results: {
        Row: {
          band_by_value: string | null
          classification_id: string
          composite_value: number | null
          expected_total: number | null
          gross_total: number | null
          organization_id: string
          result: NonNullable<Json>
          score: number | null
        }
        ComputedFields: never
        Insert: {
          band_by_value?: string | null
          classification_id: string
          composite_value?: number | null
          expected_total?: number | null
          gross_total?: number | null
          organization_id: string
          result: NonNullable<Json>
          score?: number | null
        }
        Update: {
          band_by_value?: string | null
          classification_id?: string
          composite_value?: number | null
          expected_total?: number | null
          gross_total?: number | null
          organization_id?: string
          result?: NonNullable<Json>
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "process_classification_results_classification_id_fkey"
            columns: ["classification_id"]
            isOneToOne: true
            referencedRelation: "process_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classification_results_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      process_classification_settings: {
        Row: {
          daily_limit_per_opportunity: number | null
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          daily_limit_per_opportunity?: number | null
          organization_id: string
          updated_at?: string
        }
        Update: {
          daily_limit_per_opportunity?: number | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "process_classification_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      process_classifications: {
        Row: {
          band: string | null
          calibration_version_id: string
          commission: number
          created_at: string
          id: string
          idempotency_key: string
          in_review: boolean
          input: NonNullable<Json>
          motor_version: string
          opportunity_id: string
          organization_id: string
          released_by: string | null
          replaced_by_id: string | null
          replaces_id: string | null
          seller_user_id: string
          status: string
          voided_at: string | null
          voided_by: string | null
          voided_reason: string | null
        }
        ComputedFields: never
        Insert: {
          band?: string | null
          calibration_version_id: string
          commission: number
          created_at?: string
          id?: string
          idempotency_key: string
          in_review?: boolean
          input: NonNullable<Json>
          motor_version: string
          opportunity_id: string
          organization_id: string
          released_by?: string | null
          replaced_by_id?: string | null
          replaces_id?: string | null
          seller_user_id: string
          status?: string
          voided_at?: string | null
          voided_by?: string | null
          voided_reason?: string | null
        }
        Update: {
          band?: string | null
          calibration_version_id?: string
          commission?: number
          created_at?: string
          id?: string
          idempotency_key?: string
          in_review?: boolean
          input?: NonNullable<Json>
          motor_version?: string
          opportunity_id?: string
          organization_id?: string
          released_by?: string | null
          replaced_by_id?: string | null
          replaces_id?: string | null
          seller_user_id?: string
          status?: string
          voided_at?: string | null
          voided_by?: string | null
          voided_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "process_classifications_calibration_version_id_fkey"
            columns: ["calibration_version_id"]
            isOneToOne: false
            referencedRelation: "classification_calibration_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classifications_released_by_fkey"
            columns: ["released_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classifications_replaced_by_id_fkey"
            columns: ["replaced_by_id"]
            isOneToOne: false
            referencedRelation: "process_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classifications_replaces_id_fkey"
            columns: ["replaces_id"]
            isOneToOne: false
            referencedRelation: "process_classifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classifications_seller_user_id_fkey"
            columns: ["seller_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_classifications_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          metadata: Json | null
          name: string
          organization_id: string
          product_group: string | null
          slug: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          metadata?: Json | null
          name: string
          organization_id: string
          product_group?: string | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          metadata?: Json | null
          name?: string
          organization_id?: string
          product_group?: string | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_pricing: {
        Row: {
          audio_per_minute_usd: number | null
          created_at: string
          effective_from: string
          id: string
          input_per_1k_usd: number | null
          model: string
          output_per_1k_usd: number | null
          provider: string
        }
        ComputedFields: never
        Insert: {
          audio_per_minute_usd?: number | null
          created_at?: string
          effective_from?: string
          id?: string
          input_per_1k_usd?: number | null
          model: string
          output_per_1k_usd?: number | null
          provider: string
        }
        Update: {
          audio_per_minute_usd?: number | null
          created_at?: string
          effective_from?: string
          id?: string
          input_per_1k_usd?: number | null
          model?: string
          output_per_1k_usd?: number | null
          provider?: string
        }
        Relationships: []
      }
      push_delivery_jobs: {
        Row: {
          attempts: number
          body: string | null
          business_context: string | null
          completed_at: string | null
          created_at: string
          exclude_push_token: string | null
          id: string
          kind: string
          last_error: string | null
          last_error_at: string | null
          message_id: string | null
          next_attempt_at: string
          organization_id: string
          payload: Json | null
          recipient_user_id: string
          status: string
          target_url: string | null
          thread_id: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body?: string | null
          business_context?: string | null
          completed_at?: string | null
          created_at?: string
          exclude_push_token?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          last_error_at?: string | null
          message_id?: string | null
          next_attempt_at?: string
          organization_id: string
          payload?: Json | null
          recipient_user_id: string
          status?: string
          target_url?: string | null
          thread_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          body?: string | null
          business_context?: string | null
          completed_at?: string | null
          created_at?: string
          exclude_push_token?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          last_error_at?: string | null
          message_id?: string | null
          next_attempt_at?: string
          organization_id?: string
          payload?: Json | null
          recipient_user_id?: string
          status?: string
          target_url?: string | null
          thread_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      registry_backfill_jobs: {
        Row: {
          completed_at: string | null
          conflict_items: number
          created_at: string
          error_items: number
          id: string
          kind: string
          last_contact_id: string | null
          last_error_code: string | null
          organization_id: string
          processed_items: number
          started_at: string | null
          status: string
          total_items: number
          updated_at: string
          verified_items: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          conflict_items?: number
          created_at?: string
          error_items?: number
          id?: string
          kind?: string
          last_contact_id?: string | null
          last_error_code?: string | null
          organization_id: string
          processed_items?: number
          started_at?: string | null
          status?: string
          total_items?: number
          updated_at?: string
          verified_items?: number
        }
        Update: {
          completed_at?: string | null
          conflict_items?: number
          created_at?: string
          error_items?: number
          id?: string
          kind?: string
          last_contact_id?: string | null
          last_error_code?: string | null
          organization_id?: string
          processed_items?: number
          started_at?: string | null
          status?: string
          total_items?: number
          updated_at?: string
          verified_items?: number
        }
        Relationships: [
          {
            foreignKeyName: "registry_backfill_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      registry_data_conflicts: {
        Row: {
          company_id: string | null
          conflict_type: string
          contact_id: string | null
          created_at: string
          current_value: string | null
          id: string
          organization_id: string
          provider_value: string | null
          resolved_at: string | null
          resolved_by_user_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          conflict_type: string
          contact_id?: string | null
          created_at?: string
          current_value?: string | null
          id?: string
          organization_id: string
          provider_value?: string | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          status?: string
        }
        Update: {
          company_id?: string | null
          conflict_type?: string
          contact_id?: string | null
          created_at?: string
          current_value?: string | null
          id?: string
          organization_id?: string
          provider_value?: string | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "registry_data_conflicts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registry_data_conflicts_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registry_data_conflicts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registry_data_conflicts_resolved_by_user_id_fkey"
            columns: ["resolved_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      registry_lookup_audit: {
        Row: {
          created_at: string
          duration_ms: number | null
          error_code: string | null
          http_status: number | null
          id: string
          identifier_hash: string
          identifier_suffix: string | null
          lookup_kind: string
          organization_id: string
          outcome: string
          provider: string
          provider_code: string | null
          provider_message: string | null
          requested_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          http_status?: number | null
          id?: string
          identifier_hash: string
          identifier_suffix?: string | null
          lookup_kind: string
          organization_id: string
          outcome: string
          provider: string
          provider_code?: string | null
          provider_message?: string | null
          requested_by_user_id?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          http_status?: number | null
          id?: string
          identifier_hash?: string
          identifier_suffix?: string | null
          lookup_kind?: string
          organization_id?: string
          outcome?: string
          provider?: string
          provider_code?: string | null
          provider_message?: string | null
          requested_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registry_lookup_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registry_lookup_audit_requested_by_user_id_fkey"
            columns: ["requested_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      registry_lookup_cache: {
        Row: {
          created_at: string
          expires_at: string
          identifier_hash: string
          lookup_kind: string
          normalized_payload: NonNullable<Json>
          provider: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          identifier_hash: string
          lookup_kind: string
          normalized_payload: NonNullable<Json>
          provider: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          identifier_hash?: string
          lookup_kind?: string
          normalized_payload?: NonNullable<Json>
          provider?: string
          updated_at?: string
        }
        Relationships: []
      }
      registry_provider_settings: {
        Row: {
          cpf_lookup_enabled: boolean
          documented_purpose: string | null
          enabled_at: string | null
          enabled_by_user_id: string | null
          organization_id: string
          privacy_notice_updated_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cpf_lookup_enabled?: boolean
          documented_purpose?: string | null
          enabled_at?: string | null
          enabled_by_user_id?: string | null
          organization_id: string
          privacy_notice_updated_at?: string | null
          updated_at?: string
        }
        Update: {
          cpf_lookup_enabled?: boolean
          documented_purpose?: string | null
          enabled_at?: string | null
          enabled_by_user_id?: string | null
          organization_id?: string
          privacy_notice_updated_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "registry_provider_settings_enabled_by_user_id_fkey"
            columns: ["enabled_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registry_provider_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_events: {
        Row: {
          contact_id: string | null
          created_at: string
          event_type: string
          id: string
          message_id: string | null
          occurred_at: string
          opportunity_id: string | null
          organization_id: string
          payload: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          message_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id: string
          payload?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          message_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id?: string
          payload?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      sales_journeys: {
        Row: {
          boundary_version: number
          computed_at: string
          contact_id: string | null
          contract_signed_at: string | null
          end_reason: string
          ended_at: string | null
          first_human_response_at: string | null
          first_inbound_at: string | null
          first_message_at: string | null
          first_outbound_at: string | null
          last_inbound_at: string | null
          last_message_at: string | null
          lost_at: string | null
          opportunity_id: string
          organization_id: string
          owner_user_id: string | null
          stage_path: Json | null
          started_at: string
          won_at: string | null
        }
        ComputedFields: never
        Insert: {
          boundary_version?: number
          computed_at?: string
          contact_id?: string | null
          contract_signed_at?: string | null
          end_reason?: string
          ended_at?: string | null
          first_human_response_at?: string | null
          first_inbound_at?: string | null
          first_message_at?: string | null
          first_outbound_at?: string | null
          last_inbound_at?: string | null
          last_message_at?: string | null
          lost_at?: string | null
          opportunity_id: string
          organization_id: string
          owner_user_id?: string | null
          stage_path?: Json | null
          started_at: string
          won_at?: string | null
        }
        Update: {
          boundary_version?: number
          computed_at?: string
          contact_id?: string | null
          contract_signed_at?: string | null
          end_reason?: string
          ended_at?: string | null
          first_human_response_at?: string | null
          first_inbound_at?: string | null
          first_message_at?: string | null
          first_outbound_at?: string | null
          last_inbound_at?: string | null
          last_message_at?: string | null
          lost_at?: string | null
          opportunity_id?: string
          organization_id?: string
          owner_user_id?: string | null
          stage_path?: Json | null
          started_at?: string
          won_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_journeys_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_journeys_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_journeys_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "sales_journeys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_journeys_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_roster: {
        Row: {
          active: boolean
          created_at: string
          notes: string | null
          organization_id: string
          role: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          notes?: string | null
          organization_id: string
          role?: string
          source?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          notes?: string | null
          organization_id?: string
          role?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_roster_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_roster_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_views: {
        Row: {
          created_at: string | null
          filters: Json | null
          id: string
          is_default: boolean | null
          module: string
          name: string
          organization_id: string
          owner_user_id: string | null
          sort: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          filters?: Json | null
          id?: string
          is_default?: boolean | null
          module: string
          name: string
          organization_id: string
          owner_user_id?: string | null
          sort?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          filters?: Json | null
          id?: string
          is_default?: boolean | null
          module?: string
          name?: string
          organization_id?: string
          owner_user_id?: string | null
          sort?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_views_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_views_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_messages: {
        Row: {
          ai_agent_id: string | null
          channel: string | null
          contact_id: string
          content: string
          created_at: string | null
          created_by: string | null
          error_message: string | null
          id: string
          organization_id: string
          reason: string | null
          retry_count: number | null
          scheduled_at: string
          sent_at: string | null
          status: string | null
          thread_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ai_agent_id?: string | null
          channel?: string | null
          contact_id: string
          content: string
          created_at?: string | null
          created_by?: string | null
          error_message?: string | null
          id?: string
          organization_id: string
          reason?: string | null
          retry_count?: number | null
          scheduled_at: string
          sent_at?: string | null
          status?: string | null
          thread_id?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_agent_id?: string | null
          channel?: string | null
          contact_id?: string
          content?: string
          created_at?: string | null
          created_by?: string | null
          error_message?: string | null
          id?: string
          organization_id?: string
          reason?: string | null
          retry_count?: number | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string | null
          thread_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_messages_ai_agent_id_fkey"
            columns: ["ai_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_metrics_daily: {
        Row: {
          audios_received: number
          audios_sent: number
          avg_days_before_lost: number | null
          avg_messages_per_lost: number | null
          avg_response_seconds: number | null
          day: string
          follow_ups_count: number
          hot_leads_abandoned: number
          leads_lost: number
          leads_touched: number
          leads_won: number
          median_response_seconds: number | null
          messages_received: number
          messages_sent: number
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audios_received?: number
          audios_sent?: number
          avg_days_before_lost?: number | null
          avg_messages_per_lost?: number | null
          avg_response_seconds?: number | null
          day: string
          follow_ups_count?: number
          hot_leads_abandoned?: number
          leads_lost?: number
          leads_touched?: number
          leads_won?: number
          median_response_seconds?: number | null
          messages_received?: number
          messages_sent?: number
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          audios_received?: number
          audios_sent?: number
          avg_days_before_lost?: number | null
          avg_messages_per_lost?: number | null
          avg_response_seconds?: number | null
          day?: string
          follow_ups_count?: number
          hot_leads_abandoned?: number
          leads_lost?: number
          leads_touched?: number
          leads_won?: number
          median_response_seconds?: number | null
          messages_received?: number
          messages_sent?: number
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      service_conversation_analyses: {
        Row: {
          analysis: Json | null
          analysis_version: string
          assigned_user_id: string | null
          audio_count: number
          completion_tokens: number | null
          contact_id: string | null
          cost_usd: number | null
          created_at: string
          error: string | null
          first_message_at: string | null
          id: string
          last_inbound_at: string | null
          last_message_at: string | null
          lead_message_count: number
          message_count: number
          model: string
          organization_id: string
          prompt_tokens: number | null
          run_id: string
          status: string
          team_message_count: number
          thread_id: string
          transcript_chars: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          analysis_version: string
          assigned_user_id?: string | null
          audio_count?: number
          completion_tokens?: number | null
          contact_id?: string | null
          cost_usd?: number | null
          created_at?: string
          error?: string | null
          first_message_at?: string | null
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          lead_message_count?: number
          message_count?: number
          model: string
          organization_id: string
          prompt_tokens?: number | null
          run_id: string
          status?: string
          team_message_count?: number
          thread_id: string
          transcript_chars?: number
          updated_at?: string
        }
        Update: {
          analysis?: Json | null
          analysis_version?: string
          assigned_user_id?: string | null
          audio_count?: number
          completion_tokens?: number | null
          contact_id?: string | null
          cost_usd?: number | null
          created_at?: string
          error?: string | null
          first_message_at?: string | null
          id?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          lead_message_count?: number
          message_count?: number
          model?: string
          organization_id?: string
          prompt_tokens?: number | null
          run_id?: string
          status?: string
          team_message_count?: number
          thread_id?: string
          transcript_chars?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_conversation_analyses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_conversation_analyses_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "conversation_analysis_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_conversation_analyses_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_request_participants: {
        Row: {
          auto_error: string | null
          cpf: string | null
          created_at: string
          email: string
          id: string
          name: string
          opened_at: string | null
          order_index: number
          organization_id: string
          phone: string | null
          provider_participant_id: string | null
          ref: string
          request_id: string
          role: string
          signed_at: string | null
          signing_mode: string
          status: string
          template_role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_error?: string | null
          cpf?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          opened_at?: string | null
          order_index?: number
          organization_id: string
          phone?: string | null
          provider_participant_id?: string | null
          ref: string
          request_id: string
          role?: string
          signed_at?: string | null
          signing_mode?: string
          status?: string
          template_role?: string | null
          updated_at?: string
        }
        Update: {
          auto_error?: string | null
          cpf?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          opened_at?: string | null
          order_index?: number
          organization_id?: string
          phone?: string | null
          provider_participant_id?: string | null
          ref?: string
          request_id?: string
          role?: string
          signed_at?: string | null
          signing_mode?: string
          status?: string
          template_role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "signature_request_participants_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_request_participants_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "signature_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_requests: {
        Row: {
          cancelled_at: string | null
          completed_at: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          created_via: string
          engine: string
          id: string
          idempotency_key: string
          last_error: string | null
          opportunity_id: string
          organization_id: string
          provider_documents: NonNullable<Json>
          provider_operation_id: string | null
          sent_at: string | null
          snapshot: NonNullable<Json>
          snapshot_sha256: string
          status: string
          template_id: string | null
          template_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          created_via?: string
          engine?: string
          id?: string
          idempotency_key: string
          last_error?: string | null
          opportunity_id: string
          organization_id: string
          provider_documents?: NonNullable<Json>
          provider_operation_id?: string | null
          sent_at?: string | null
          snapshot: NonNullable<Json>
          snapshot_sha256: string
          status?: string
          template_id?: string | null
          template_name?: string | null
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          created_via?: string
          engine?: string
          id?: string
          idempotency_key?: string
          last_error?: string | null
          opportunity_id?: string
          organization_id?: string
          provider_documents?: NonNullable<Json>
          provider_operation_id?: string | null
          sent_at?: string | null
          snapshot?: NonNullable<Json>
          snapshot_sha256?: string
          status?: string
          template_id?: string | null
          template_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "signature_requests_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_requests_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_requests_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "signature_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_whatsapp_deliveries: {
        Row: {
          contact_id: string
          created_at: string
          created_by: string
          endpoint_id: string
          id: string
          message_id: string | null
          organization_id: string
          participant_id: string
          request_id: string
          status: string
          template_id: string
          thread_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          created_by: string
          endpoint_id: string
          id: string
          message_id?: string | null
          organization_id: string
          participant_id: string
          request_id: string
          status?: string
          template_id: string
          thread_id?: string | null
          updated_at?: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          created_by?: string
          endpoint_id?: string
          id?: string
          message_id?: string | null
          organization_id?: string
          participant_id?: string
          request_id?: string
          status?: string
          template_id?: string
          thread_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "signature_whatsapp_deliveries_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "signature_request_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "signature_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_deliveries_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_whatsapp_settings: {
        Row: {
          header_image_url: string | null
          organization_id: string
          organization_integration_id: string
          template_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          header_image_url?: string | null
          organization_id: string
          organization_integration_id: string
          template_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          header_image_url?: string | null
          organization_id?: string
          organization_integration_id?: string
          template_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signature_whatsapp_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_settings_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: true
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_settings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_whatsapp_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      site_pixels: {
        Row: {
          created_at: string
          organization_id: string
          public_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organization_id: string
          public_key: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          public_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_pixels_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      site_visits: {
        Row: {
          contact_id: string | null
          evidence: NonNullable<Json>
          id: string
          ip_address: unknown
          landing_url: string | null
          linked_at: string | null
          occurred_at: string
          organization_id: string
          page_host: string | null
          ref_code: string
          referrer_host: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          evidence?: NonNullable<Json>
          id?: string
          ip_address?: unknown
          landing_url?: string | null
          linked_at?: string | null
          occurred_at?: string
          organization_id: string
          page_host?: string | null
          ref_code: string
          referrer_host?: string | null
          visitor_id: string
        }
        Update: {
          contact_id?: string | null
          evidence?: NonNullable<Json>
          id?: string
          ip_address?: unknown
          landing_url?: string | null
          linked_at?: string | null
          occurred_at?: string
          organization_id?: string
          page_host?: string | null
          ref_code?: string
          referrer_host?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_visits_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_visits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      social_conversations: {
        Row: {
          avatar_url: string | null
          conversation_id: string | null
          last_message: string | null
          name: string | null
          organization_id: string
          participant_id: string
          platform: string
          profile_data: Json | null
          profile_link: string | null
          profile_page_id: string | null
          profile_refresh_after: string | null
          refreshed_at: string
          updated_time: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          conversation_id?: string | null
          last_message?: string | null
          name?: string | null
          organization_id: string
          participant_id: string
          platform: string
          profile_data?: Json | null
          profile_link?: string | null
          profile_page_id?: string | null
          profile_refresh_after?: string | null
          refreshed_at?: string
          updated_time?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          conversation_id?: string | null
          last_message?: string | null
          name?: string | null
          organization_id?: string
          participant_id?: string
          platform?: string
          profile_data?: Json | null
          profile_link?: string | null
          profile_page_id?: string | null
          profile_refresh_after?: string | null
          refreshed_at?: string
          updated_time?: string | null
          username?: string | null
        }
        Relationships: []
      }
      social_messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string | null
          created_time: string | null
          from_name: string | null
          from_page: boolean
          message_id: string
          organization_id: string
          participant_id: string
          platform: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body?: string | null
          created_time?: string | null
          from_name?: string | null
          from_page?: boolean
          message_id: string
          organization_id: string
          participant_id: string
          platform: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string | null
          created_time?: string | null
          from_name?: string | null
          from_page?: boolean
          message_id?: string
          organization_id?: string
          participant_id?: string
          platform?: string
        }
        Relationships: []
      }
      subscription_usage: {
        Row: {
          current_seat_count: number
          id: string
          last_calculated_at: string | null
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          current_seat_count?: number
          id?: string
          last_calculated_at?: string | null
          subscription_id: string
        }
        Update: {
          current_seat_count?: number
          id?: string
          last_calculated_at?: string | null
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_usage_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: true
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_period: string | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          extended_trial_days: number | null
          id: string
          is_free_plan: boolean | null
          locked_price_monthly: number | null
          locked_price_yearly: number | null
          max_seats: number | null
          organization_id: string
          original_trial_days: number | null
          plan_id: string | null
          plan_name: string | null
          price_locked_at: string | null
          price_per_seat: number | null
          status: Database["public"]["Enums"]["subscription_status"] | null
          trial_ends_at: string | null
          trial_extended_by_admin_id: string | null
          trial_extension_reason: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          billing_period?: string | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          extended_trial_days?: number | null
          id?: string
          is_free_plan?: boolean | null
          locked_price_monthly?: number | null
          locked_price_yearly?: number | null
          max_seats?: number | null
          organization_id: string
          original_trial_days?: number | null
          plan_id?: string | null
          plan_name?: string | null
          price_locked_at?: string | null
          price_per_seat?: number | null
          status?: Database["public"]["Enums"]["subscription_status"] | null
          trial_ends_at?: string | null
          trial_extended_by_admin_id?: string | null
          trial_extension_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          billing_period?: string | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          extended_trial_days?: number | null
          id?: string
          is_free_plan?: boolean | null
          locked_price_monthly?: number | null
          locked_price_yearly?: number | null
          max_seats?: number | null
          organization_id?: string
          original_trial_days?: number | null
          plan_id?: string | null
          plan_name?: string | null
          price_locked_at?: string | null
          price_per_seat?: number | null
          status?: Database["public"]["Enums"]["subscription_status"] | null
          trial_ends_at?: string | null
          trial_extended_by_admin_id?: string | null
          trial_extension_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_trial_extended_by_admin_id_fkey"
            columns: ["trial_extended_by_admin_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      support_agent_ratings: {
        Row: {
          agent_id: string | null
          answer: string | null
          answered_at: string | null
          ask_message_id: string | null
          ask_status: string
          asked_at: string
          asked_on: string
          contact_id: string | null
          created_at: string
          id: string
          organization_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          answer?: string | null
          answered_at?: string | null
          ask_message_id?: string | null
          ask_status?: string
          asked_at?: string
          asked_on: string
          contact_id?: string | null
          created_at?: string
          id?: string
          organization_id: string
          thread_id: string
        }
        Update: {
          agent_id?: string | null
          answer?: string | null
          answered_at?: string | null
          ask_message_id?: string | null
          ask_status?: string
          asked_at?: string
          asked_on?: string
          contact_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_agent_ratings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_agent_ratings_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_agent_ratings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_agent_ratings_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      support_categories: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          key: string
          label: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          key: string
          label: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          key?: string
          label?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      support_sla_configs: {
        Row: {
          business_hours_only: boolean
          category_id: string | null
          created_at: string
          first_response_minutes: number
          id: string
          is_active: boolean
          organization_id: string
          priority: string
          resolution_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_hours_only?: boolean
          category_id?: string | null
          created_at?: string
          first_response_minutes?: number
          id?: string
          is_active?: boolean
          organization_id: string
          priority?: string
          resolution_minutes?: number
          updated_at?: string
        }
        Update: {
          business_hours_only?: boolean
          category_id?: string | null
          created_at?: string
          first_response_minutes?: number
          id?: string
          is_active?: boolean
          organization_id?: string
          priority?: string
          resolution_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_sla_configs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "support_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_sla_configs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      suvsign_v2_credentials: {
        Row: {
          api_key_ciphertext: string
          api_key_last4: string | null
          base_url: string
          created_at: string
          disconnected_at: string | null
          last_test_at: string | null
          last_test_ok: boolean | null
          organization_id: string
          updated_at: string
          updated_by: string | null
          webhook_secret_ciphertext: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_ciphertext: string
          api_key_last4?: string | null
          base_url?: string
          created_at?: string
          disconnected_at?: string | null
          last_test_at?: string | null
          last_test_ok?: boolean | null
          organization_id: string
          updated_at?: string
          updated_by?: string | null
          webhook_secret_ciphertext?: string | null
        }
        Update: {
          api_key_ciphertext?: string
          api_key_last4?: string | null
          base_url?: string
          created_at?: string
          disconnected_at?: string | null
          last_test_at?: string | null
          last_test_ok?: boolean | null
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
          webhook_secret_ciphertext?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suvsign_v2_credentials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suvsign_v2_credentials_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      suvsign_v2_template_document_types: {
        Row: {
          created_at: string
          created_by: string | null
          document_type_id: string
          id: string
          organization_id: string
          template_id: string
          template_name: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          document_type_id: string
          id?: string
          organization_id: string
          template_id: string
          template_name?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document_type_id?: string
          id?: string
          organization_id?: string
          template_id?: string
          template_name?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suvsign_v2_template_document_types_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suvsign_v2_template_document_types_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suvsign_v2_template_document_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suvsign_v2_template_document_types_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tag_assignments: {
        Row: {
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          organization_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          organization_id: string
          tag_id: string
        }
        Update: {
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          organization_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tag_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tags_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_due_notifications: {
        Row: {
          due_at: string
          kind: string
          notified_at: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          due_at: string
          kind: string
          notified_at?: string
          task_id: string
        }
        Update: {
          due_at?: string
          kind?: string
          notified_at?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_due_notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_user_id: string
          completed_at: string | null
          completion_notes: string | null
          contact_id: string | null
          created_at: string | null
          created_by_user_id: string | null
          deleted_at: string | null
          description: string | null
          due_at: string | null
          id: string
          is_sample: boolean | null
          opportunity_id: string | null
          organization_id: string
          postpone_reason: string | null
          priority: Database["public"]["Enums"]["task_priority"] | null
          requested_by_user_id: string | null
          resolution_text: string | null
          source_external_id: string | null
          status: Database["public"]["Enums"]["task_status"] | null
          task_type: string | null
          thread_id: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_user_id: string
          completed_at?: string | null
          completion_notes?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          deleted_at?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          is_sample?: boolean | null
          opportunity_id?: string | null
          organization_id: string
          postpone_reason?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          requested_by_user_id?: string | null
          resolution_text?: string | null
          source_external_id?: string | null
          status?: Database["public"]["Enums"]["task_status"] | null
          task_type?: string | null
          thread_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          assigned_user_id?: string
          completed_at?: string | null
          completion_notes?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          deleted_at?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          is_sample?: boolean | null
          opportunity_id?: string | null
          organization_id?: string
          postpone_reason?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          requested_by_user_id?: string | null
          resolution_text?: string | null
          source_external_id?: string | null
          status?: Database["public"]["Enums"]["task_status"] | null
          task_type?: string | null
          thread_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_user_id_fkey"
            columns: ["created_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "vw_intel_won_vs_lost_30d"
            referencedColumns: ["opportunity_id"]
          },
          {
            foreignKeyName: "tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_requested_by_user_id_fkey"
            columns: ["requested_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          organization_id: string
          team_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organization_id: string
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_organization_id_fkey"
            columns: ["team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "team_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      team_memberships: {
        Row: {
          active: boolean
          assigned_at: string
          assigned_by_user_id: string | null
          created_at: string
          ended_at: string | null
          id: string
          is_primary: boolean
          metadata: NonNullable<Json>
          organization_id: string
          parent_id: string
          parent_type: string
          role: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          assigned_at?: string
          assigned_by_user_id?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          is_primary?: boolean
          metadata?: NonNullable<Json>
          organization_id: string
          parent_id: string
          parent_type: string
          role?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          assigned_at?: string
          assigned_by_user_id?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          is_primary?: boolean
          metadata?: NonNullable<Json>
          organization_id?: string
          parent_id?: string
          parent_type?: string
          role?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_memberships_assigned_by_user_id_fkey"
            columns: ["assigned_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      telephony_number_purchase_intents: {
        Row: {
          address_requirements: string | null
          address_sid: string | null
          assigned_user_id: string | null
          capabilities: NonNullable<Json>
          created_at: string
          currency: string | null
          error_code: string | null
          error_detail: string | null
          expires_at: string
          friendly_name: string | null
          id: string
          idempotency_key: string
          iso_country: string
          missed_call_owner_user_id: string
          monthly_price: number | null
          number_kind: string
          number_type: string
          organization_id: string
          organization_integration_id: string
          phone_number: string
          phone_number_id: string | null
          provider: string
          provider_number_id: string | null
          purchased_at: string | null
          regulatory_bundle_sid: string | null
          regulatory_requirements: NonNullable<Json>
          requested_by_user_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_requirements?: string | null
          address_sid?: string | null
          assigned_user_id?: string | null
          capabilities?: NonNullable<Json>
          created_at?: string
          currency?: string | null
          error_code?: string | null
          error_detail?: string | null
          expires_at: string
          friendly_name?: string | null
          id?: string
          idempotency_key: string
          iso_country: string
          missed_call_owner_user_id: string
          monthly_price?: number | null
          number_kind: string
          number_type: string
          organization_id: string
          organization_integration_id: string
          phone_number: string
          phone_number_id?: string | null
          provider?: string
          provider_number_id?: string | null
          purchased_at?: string | null
          regulatory_bundle_sid?: string | null
          regulatory_requirements?: NonNullable<Json>
          requested_by_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          address_requirements?: string | null
          address_sid?: string | null
          assigned_user_id?: string | null
          capabilities?: NonNullable<Json>
          created_at?: string
          currency?: string | null
          error_code?: string | null
          error_detail?: string | null
          expires_at?: string
          friendly_name?: string | null
          id?: string
          idempotency_key?: string
          iso_country?: string
          missed_call_owner_user_id?: string
          monthly_price?: number | null
          number_kind?: string
          number_type?: string
          organization_id?: string
          organization_integration_id?: string
          phone_number?: string
          phone_number_id?: string | null
          provider?: string
          provider_number_id?: string | null
          purchased_at?: string | null
          regulatory_bundle_sid?: string | null
          regulatory_requirements?: NonNullable<Json>
          requested_by_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telephony_number_purchase_inte_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_number_purchase_intent_missed_call_owner_user_id_fkey"
            columns: ["missed_call_owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_number_purchase_intents_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_number_purchase_intents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_number_purchase_intents_phone_number_id_fkey"
            columns: ["phone_number_id"]
            isOneToOne: false
            referencedRelation: "organization_phone_numbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_number_purchase_intents_requested_by_user_id_fkey"
            columns: ["requested_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      telephony_presence: {
        Row: {
          active_call_id: string | null
          created_at: string
          last_seen_at: string
          organization_id: string
          session_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_call_id?: string | null
          created_at?: string
          last_seen_at?: string
          organization_id: string
          session_id: string
          status?: string
          user_id: string
        }
        Update: {
          active_call_id?: string | null
          created_at?: string
          last_seen_at?: string
          organization_id?: string
          session_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telephony_presence_active_call_id_fkey"
            columns: ["active_call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_presence_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_presence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      telephony_transfer_reservations: {
        Row: {
          call_id: string
          consultation_sequence: number
          created_at: string
          expires_at: string
          id: string
          organization_id: string
          transfer_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          call_id: string
          consultation_sequence: number
          created_at?: string
          expires_at?: string
          id?: string
          organization_id: string
          transfer_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          call_id?: string
          consultation_sequence?: number
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          transfer_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telephony_transfer_reservations_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_transfer_reservations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_transfer_reservations_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "call_transfers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_transfer_reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      telephony_user_settings: {
        Row: {
          created_at: string
          dnd_until: string | null
          organization_id: string
          receive_calls_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dnd_until?: string | null
          organization_id: string
          receive_calls_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dnd_until?: string | null
          organization_id?: string
          receive_calls_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telephony_user_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telephony_user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_assignment_history: {
        Row: {
          action_type: string
          created_at: string
          from_user_id: string | null
          id: string
          metadata: NonNullable<Json>
          organization_id: string
          performed_by_user_id: string | null
          reason: string | null
          thread_id: string
          to_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          from_user_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id: string
          performed_by_user_id?: string | null
          reason?: string | null
          thread_id: string
          to_user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          from_user_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string
          performed_by_user_id?: string | null
          reason?: string | null
          thread_id?: string
          to_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "thread_assignment_history_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_assignment_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_assignment_history_performed_by_user_id_fkey"
            columns: ["performed_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_assignment_history_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_assignment_history_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_reply_endpoint_prefs: {
        Row: {
          created_at: string
          endpoint_id: string
          id: string
          organization_id: string
          thread_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint_id: string
          id?: string
          organization_id: string
          thread_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          endpoint_id?: string
          id?: string
          organization_id?: string
          thread_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_reply_endpoint_prefs_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_reply_endpoint_prefs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_reply_endpoint_prefs_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_reply_endpoint_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_routing_rules: {
        Row: {
          action: NonNullable<Json>
          condition: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          name: string
          organization_id: string
          priority: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action?: NonNullable<Json>
          condition?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          priority?: number
          updated_at?: string
        }
        Update: {
          action?: NonNullable<Json>
          condition?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          priority?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_routing_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_organizations: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          last_assigned_at: string | null
          organization_id: string
          permission_profile_id: string
          round_robin_active: boolean
          round_robin_queues: string[]
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_assigned_at?: string | null
          organization_id: string
          permission_profile_id: string
          round_robin_active?: boolean
          round_robin_queues?: string[]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_assigned_at?: string | null
          organization_id?: string
          permission_profile_id?: string
          round_robin_active?: boolean
          round_robin_queues?: string[]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_organizations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_organizations_permission_profile_id_fkey"
            columns: ["permission_profile_id"]
            isOneToOne: false
            referencedRelation: "permission_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_organizations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_push_tokens: {
        Row: {
          app_version: string | null
          created_at: string
          expo_push_token: string
          id: string
          is_active: boolean
          last_seen_at: string
          platform: string
          supports_read_sync: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          expo_push_token: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          platform: string
          supports_read_sync?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          app_version?: string | null
          created_at?: string
          expo_push_token?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          platform?: string
          supports_read_sync?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reply_endpoints: {
        Row: {
          created_at: string
          endpoint_id: string
          granted_by_user_id: string | null
          id: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint_id: string
          granted_by_user_id?: string | null
          id?: string
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          endpoint_id?: string
          granted_by_user_id?: string | null
          id?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reply_endpoints_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reply_endpoints_granted_by_user_id_fkey"
            columns: ["granted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reply_endpoints_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reply_endpoints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          created_at: string | null
          device_id: string
          id: string
          last_seen_at: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          device_id: string
          id?: string
          last_seen_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_id?: string
          id?: string
          last_seen_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_widget_preferences: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          pinned_widget_keys: string[]
          screen: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          pinned_widget_keys?: string[]
          screen: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          pinned_widget_keys?: string[]
          screen?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_widget_preferences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_widget_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_widget_workspace: {
        Row: {
          created_at: string
          id: string
          layout: NonNullable<Json>
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_widget_workspace_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_widget_workspace_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_user_id: string | null
          avatar_url: string | null
          created_at: string | null
          email: string
          first_name: string | null
          full_name: string
          id: string
          is_platform_admin: boolean | null
          last_name: string | null
          locale: string | null
          timezone: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_url?: string | null
          created_at?: string | null
          email: string
          first_name?: string | null
          full_name: string
          id?: string
          is_platform_admin?: boolean | null
          last_name?: string | null
          locale?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          avatar_url?: string | null
          created_at?: string | null
          email?: string
          first_name?: string | null
          full_name?: string
          id?: string
          is_platform_admin?: boolean | null
          last_name?: string | null
          locale?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      wa_block_recovery_items: {
        Row: {
          agent_id: string | null
          block_since: string
          contact_id: string | null
          created_at: string
          id: string
          last_inbound_at: string | null
          organization_id: string
          organization_integration_id: string
          processed_at: string | null
          result: string | null
          status: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          block_since: string
          contact_id?: string | null
          created_at?: string
          id?: string
          last_inbound_at?: string | null
          organization_id: string
          organization_integration_id: string
          processed_at?: string | null
          result?: string | null
          status?: string
          thread_id: string
        }
        Update: {
          agent_id?: string | null
          block_since?: string
          contact_id?: string | null
          created_at?: string
          id?: string
          last_inbound_at?: string | null
          organization_id?: string
          organization_integration_id?: string
          processed_at?: string | null
          result?: string | null
          status?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_block_recovery_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_block_recovery_items_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_block_recovery_items_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      webchat_session_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          organization_id: string
          role: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id: string
          role: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webchat_session_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webchat_session_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "webchat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      webchat_sessions: {
        Row: {
          contact_id: string | null
          created_at: string
          endpoint_id: string
          expires_at: string
          fbc: string | null
          fbclid: string | null
          fbp: string | null
          flow_state: NonNullable<Json>
          id: string
          ip: unknown
          landing_url: string | null
          last_seen_at: string
          organization_id: string
          phone_verified: boolean
          promoted_at: string | null
          referrer: string | null
          status: string
          thread_id: string | null
          token_hash: string
          updated_at: string
          user_agent: string | null
          utm: NonNullable<Json>
          visitor_name: string | null
          visitor_phone: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          endpoint_id: string
          expires_at?: string
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          flow_state?: NonNullable<Json>
          id?: string
          ip?: unknown
          landing_url?: string | null
          last_seen_at?: string
          organization_id: string
          phone_verified?: boolean
          promoted_at?: string | null
          referrer?: string | null
          status?: string
          thread_id?: string | null
          token_hash: string
          updated_at?: string
          user_agent?: string | null
          utm?: NonNullable<Json>
          visitor_name?: string | null
          visitor_phone?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          endpoint_id?: string
          expires_at?: string
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          flow_state?: NonNullable<Json>
          id?: string
          ip?: unknown
          landing_url?: string | null
          last_seen_at?: string
          organization_id?: string
          phone_verified?: boolean
          promoted_at?: string | null
          referrer?: string | null
          status?: string
          thread_id?: string | null
          token_hash?: string
          updated_at?: string
          user_agent?: string | null
          utm?: NonNullable<Json>
          visitor_name?: string | null
          visitor_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webchat_sessions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webchat_sessions_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "communication_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webchat_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webchat_sessions_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_field_mappings: {
        Row: {
          created_at: string | null
          default_value: string | null
          direction: string
          entity_type: string
          external_field: string
          id: string
          internal_field: string
          is_required: boolean | null
          organization_id: string
          transform_type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_value?: string | null
          direction?: string
          entity_type?: string
          external_field: string
          id?: string
          internal_field: string
          is_required?: boolean | null
          organization_id: string
          transform_type?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_value?: string | null
          direction?: string
          entity_type?: string
          external_field?: string
          id?: string
          internal_field?: string
          is_required?: boolean | null
          organization_id?: string
          transform_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_field_mappings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_button_events: {
        Row: {
          button_text: string | null
          contact_id: string | null
          created_at: string
          id: string
          message_id: string
          opportunity_id: string | null
          organization_id: string
          pending_sends: NonNullable<Json>
          results: NonNullable<Json>
          rule_id: string | null
          sends_claimed_at: string | null
          sends_result: Json | null
          sends_status: string
          status: string
          template_id: string | null
          thread_id: string | null
        }
        ComputedFields: never
        Insert: {
          button_text?: string | null
          contact_id?: string | null
          created_at?: string
          id?: string
          message_id: string
          opportunity_id?: string | null
          organization_id: string
          pending_sends?: NonNullable<Json>
          results?: NonNullable<Json>
          rule_id?: string | null
          sends_claimed_at?: string | null
          sends_result?: Json | null
          sends_status?: string
          status: string
          template_id?: string | null
          thread_id?: string | null
        }
        Update: {
          button_text?: string | null
          contact_id?: string | null
          created_at?: string
          id?: string
          message_id?: string
          opportunity_id?: string | null
          organization_id?: string
          pending_sends?: NonNullable<Json>
          results?: NonNullable<Json>
          rule_id?: string | null
          sends_claimed_at?: string | null
          sends_result?: Json | null
          sends_status?: string
          status?: string
          template_id?: string | null
          thread_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_button_events_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_button_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_button_events_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_button_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_button_rules: {
        Row: {
          actions: NonNullable<Json>
          button_key: string
          button_text: string
          counts_as_reply: boolean
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          organization_id: string
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions?: NonNullable<Json>
          button_key: string
          button_text: string
          counts_as_reply?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          organization_id: string
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          actions?: NonNullable<Json>
          button_key?: string
          button_text?: string
          counts_as_reply?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          organization_id?: string
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_button_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_button_rules_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_otp_send_log: {
        Row: {
          created_at: string
          error_code: string | null
          id: string
          meta_message_id: string | null
          organization_id: string
          phone_hash: string
          phone_last4: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          id?: string
          meta_message_id?: string | null
          organization_id: string
          phone_hash: string
          phone_last4: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_code?: string | null
          id?: string
          meta_message_id?: string | null
          organization_id?: string
          phone_hash?: string
          phone_last4?: string
          status?: string
          template_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_otp_send_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_template_actions: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          position: number
          section: string | null
          template_id: string
          title: string
          type: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          position?: number
          section?: string | null
          template_id: string
          title: string
          type: string
          value?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          position?: number
          section?: string | null
          template_id?: string
          title?: string
          type?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_template_actions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_templates: {
        Row: {
          allowed_purposes: string[]
          body: string
          category: string | null
          components: Json | null
          created_at: string | null
          footer: string | null
          friendly_name: string
          header: string | null
          id: string
          is_active: boolean | null
          language: string | null
          last_synced_at: string | null
          meta_template_name: string | null
          meta_waba_id: string | null
          metadata: Json | null
          organization_id: string
          organization_integration_id: string | null
          provider: string
          rejection_reason: string | null
          source: string | null
          status: string | null
          template_type: string | null
          twilio_content_sid: string | null
          updated_at: string | null
          variables: Json | null
        }
        ComputedFields: never
        Insert: {
          allowed_purposes?: string[]
          body: string
          category?: string | null
          components?: Json | null
          created_at?: string | null
          footer?: string | null
          friendly_name: string
          header?: string | null
          id?: string
          is_active?: boolean | null
          language?: string | null
          last_synced_at?: string | null
          meta_template_name?: string | null
          meta_waba_id?: string | null
          metadata?: Json | null
          organization_id: string
          organization_integration_id?: string | null
          provider?: string
          rejection_reason?: string | null
          source?: string | null
          status?: string | null
          template_type?: string | null
          twilio_content_sid?: string | null
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          allowed_purposes?: string[]
          body?: string
          category?: string | null
          components?: Json | null
          created_at?: string | null
          footer?: string | null
          friendly_name?: string
          header?: string | null
          id?: string
          is_active?: boolean | null
          language?: string | null
          last_synced_at?: string | null
          meta_template_name?: string | null
          meta_waba_id?: string | null
          metadata?: Json | null
          organization_id?: string
          organization_integration_id?: string | null
          provider?: string
          rejection_reason?: string | null
          source?: string | null
          status?: string | null
          template_type?: string | null
          twilio_content_sid?: string | null
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_templates_organization_integration_id_fkey"
            columns: ["organization_integration_id"]
            isOneToOne: false
            referencedRelation: "organization_integrations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      attachments: {
        Row: {
          bucket: string | null
          created_at: string | null
          deleted_at: string | null
          document_type_id: string | null
          entity_id: string | null
          entity_type: string | null
          file_name: string | null
          id: string | null
          is_sample: boolean | null
          mime_type: string | null
          organization_id: string | null
          size_bytes: number | null
          storage_path: string | null
          uploaded_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          bucket?: string | null
          created_at?: string | null
          deleted_at?: string | null
          document_type_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          file_name?: string | null
          id?: string | null
          is_sample?: boolean | null
          mime_type?: string | null
          organization_id?: string | null
          size_bytes?: number | null
          storage_path?: string | null
          uploaded_by_user_id?: string | null
        }
        Update: {
          bucket?: string | null
          created_at?: string | null
          deleted_at?: string | null
          document_type_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          file_name?: string | null
          id?: string | null
          is_sample?: boolean | null
          mime_type?: string | null
          organization_id?: string | null
          size_bytes?: number | null
          storage_path?: string | null
          uploaded_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_uploaded_by_user_id_fkey"
            columns: ["uploaded_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
        ]
      }
      best_time_per_contact: {
        Row: {
          best_connect_rate: number | null
          best_time_slot: string | null
          contact_id: string | null
          times_connected: number | null
          total_attempts: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "calls_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      document_submissions: {
        Row: {
          attachment_id: string | null
          contact_id: string | null
          created_at: string | null
          deleted_at: string | null
          document_type_id: string | null
          id: string | null
          organization_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by_user_id: string | null
          status: string | null
          updated_at: string | null
          uploaded_at: string | null
          uploaded_by_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          document_type_id?: string | null
          id?: string | null
          organization_id?: string | null
          rejection_reason?: never
          reviewed_at?: never
          reviewed_by_user_id?: never
          status?: never
          updated_at?: string | null
          uploaded_at?: string | null
          uploaded_by_user_id?: string | null
        }
        Update: {
          attachment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          document_type_id?: string | null
          id?: string | null
          organization_id?: string | null
          rejection_reason?: never
          reviewed_at?: never
          reviewed_by_user_id?: never
          status?: never
          updated_at?: string | null
          uploaded_at?: string | null
          uploaded_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_uploaded_by_user_id_fkey"
            columns: ["uploaded_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
        ]
      }
      documents_current: {
        Row: {
          both_sides_in_file: boolean | null
          bucket: string | null
          content_hash: string | null
          created_at: string | null
          deleted_at: string | null
          display_name: string | null
          document_type_id: string | null
          entity_id: string | null
          entity_type: string | null
          expires_at: string | null
          external_ref: string | null
          external_source: string | null
          file_name: string | null
          id: string | null
          is_current: boolean | null
          is_incomplete: boolean | null
          is_sample: boolean | null
          is_single: boolean | null
          mime_type: string | null
          organization_id: string | null
          original_file_name: string | null
          reference_date: string | null
          reference_end_date: string | null
          reference_month: string | null
          root_document_id: string | null
          size_bytes: number | null
          storage_path: string | null
          superseded_at: string | null
          superseded_by_id: string | null
          uploaded_by_user_id: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          both_sides_in_file?: boolean | null
          bucket?: string | null
          content_hash?: string | null
          created_at?: string | null
          deleted_at?: string | null
          display_name?: string | null
          document_type_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          expires_at?: string | null
          external_ref?: string | null
          external_source?: string | null
          file_name?: string | null
          id?: string | null
          is_current?: boolean | null
          is_incomplete?: boolean | null
          is_sample?: boolean | null
          is_single?: boolean | null
          mime_type?: string | null
          organization_id?: string | null
          original_file_name?: string | null
          reference_date?: string | null
          reference_end_date?: string | null
          reference_month?: string | null
          root_document_id?: string | null
          size_bytes?: number | null
          storage_path?: string | null
          superseded_at?: string | null
          superseded_by_id?: string | null
          uploaded_by_user_id?: string | null
          version?: number | null
        }
        Update: {
          both_sides_in_file?: boolean | null
          bucket?: string | null
          content_hash?: string | null
          created_at?: string | null
          deleted_at?: string | null
          display_name?: string | null
          document_type_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          expires_at?: string | null
          external_ref?: string | null
          external_source?: string | null
          file_name?: string | null
          id?: string | null
          is_current?: boolean | null
          is_incomplete?: boolean | null
          is_sample?: boolean | null
          is_single?: boolean | null
          mime_type?: string | null
          organization_id?: string | null
          original_file_name?: string | null
          reference_date?: string | null
          reference_end_date?: string | null
          reference_month?: string | null
          root_document_id?: string | null
          size_bytes?: number | null
          storage_path?: string | null
          superseded_at?: string | null
          superseded_by_id?: string | null
          uploaded_by_user_id?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_uploaded_by_user_id_fkey"
            columns: ["uploaded_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["attachment_id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_root_document_id_fkey"
            columns: ["root_document_id"]
            isOneToOne: false
            referencedRelation: "documents_current"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["attachment_id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "document_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "documents_current"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_stale_claims_metrics: {
        Row: {
          ever_reclaimed: number | null
          hot_reclaimed: number | null
          last_reclaim_at: string | null
          organization_id: string | null
          stale_running_30m: number | null
          stale_running_5m: number | null
          target_action: string | null
          total_running: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_entity_sync_status: {
        Row: {
          entity_type: string | null
          internal_id: string | null
          last_synced_at: string | null
          organization_id: string | null
          worst_status: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "external_mappings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_intel_sellers_30d: {
        Row: {
          avg_audios_outbound_per_deal: number | null
          avg_buying_signals_per_deal: number | null
          avg_cycle_hours: number | null
          avg_first_response_seconds: number | null
          avg_msgs_outbound_per_deal: number | null
          avg_objections_per_deal: number | null
          deals_closed: number | null
          deals_lost: number | null
          deals_won: number | null
          organization_id: string | null
          owner_user_id: string | null
          win_rate: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_intel_won_vs_lost_30d: {
        Row: {
          audios_inbound: number | null
          audios_outbound: number | null
          avg_lead_response_seconds: number | null
          avg_seller_response_seconds: number | null
          avg_urgency_score: number | null
          buying_signals_count: number | null
          closed_at: string | null
          cycle_hours: number | null
          days_to_close: number | null
          dominant_sentiment: string | null
          first_response_seconds: number | null
          human_handoff_count: number | null
          negative_sentiment_count: number | null
          objections_count: number | null
          opp_created_at: string | null
          opportunity_id: string | null
          organization_id: string | null
          owner_user_id: string | null
          status: Database["public"]["Enums"]["opportunity_status"] | null
          total_messages_inbound: number | null
          total_messages_outbound: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_journey_timeline: {
        Row: {
          actor_type: string | null
          actor_user_id: string | null
          direction: string | null
          event_at: string | null
          event_id: string | null
          event_type: string | null
          journey_included: boolean | null
          metadata: Json | null
          opportunity_id: string | null
          organization_id: string | null
          post_boundary: boolean | null
          source_entity_id: string | null
          source_entity_type: string | null
          thread_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_marketing_ad_performance: {
        Row: {
          ad_id: string | null
          ad_name: string | null
          ad_status: string | null
          adset_id: string | null
          adset_name: string | null
          cac_brl: number | null
          campaign_id: string | null
          campaign_name: string | null
          campaign_objective: string | null
          channel: string | null
          clicks: number | null
          conversations_started: number | null
          cpc_brl: number | null
          cpl_real_brl: number | null
          cpm_brl: number | null
          created_at: string | null
          creative_body: string | null
          creative_headline: string | null
          creative_thumbnail_url: string | null
          ctr_basis_points: number | null
          destination_url: string | null
          first_lead_at: string | null
          impressions: number | null
          last_insight_date: string | null
          last_lead_at: string | null
          lead_to_opp_pct: number | null
          leads_total: number | null
          leads_with_email: number | null
          marketing_campaign_id: string | null
          metrics_synced_at: string | null
          opp_to_won_pct: number | null
          opps_lost: number | null
          opps_open: number | null
          opps_total: number | null
          opps_won: number | null
          organization_id: string | null
          pipeline_value_brl: number | null
          platform: string | null
          revenue_won_brl: number | null
          roas: number | null
          spend_brl: number | null
          spend_cents: number | null
          sync_status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_marketing_campaign_summary: {
        Row: {
          ads_active: number | null
          ads_count: number | null
          cac_brl: number | null
          campaign_id: string | null
          campaign_name: string | null
          campaign_objective: string | null
          clicks: number | null
          conversations_started: number | null
          cpc_brl: number | null
          cpl_real_brl: number | null
          ctr_basis_points: number | null
          impressions: number | null
          leads_total: number | null
          opps_lost: number | null
          opps_open: number | null
          opps_total: number | null
          opps_won: number | null
          organization_id: string | null
          pipeline_value_brl: number | null
          platform: string | null
          revenue_won_brl: number | null
          roas: number | null
          spend_brl: number | null
          spend_cents: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_marketing_funnel: {
        Row: {
          ad_id: string | null
          ad_name: string | null
          adset_name: string | null
          campaign_name: string | null
          cvr_click_to_conv_bps: number | null
          cvr_click_to_lead_overall_bps: number | null
          cvr_conv_to_lead_bps: number | null
          cvr_imp_to_click_bps: number | null
          cvr_lead_to_opp_bps: number | null
          cvr_opp_to_won_bps: number | null
          marketing_campaign_id: string | null
          organization_id: string | null
          stage_1_impressions: number | null
          stage_2_clicks: number | null
          stage_3_conversations: number | null
          stage_4_leads: number | null
          stage_5_opps: number | null
          stage_6_won: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_meta_media_performance: {
        Row: {
          caption: string | null
          comments: number | null
          connection_id: string | null
          engagement: number | null
          external_id: string | null
          has_insights: boolean | null
          id: string | null
          impressions: number | null
          insights_synced_at: string | null
          likes: number | null
          media_type: string | null
          organization_id: string | null
          permalink: string | null
          platform: string | null
          published_at: string | null
          reach: number | null
          saves: number | null
          shares: number | null
          thumbnail_url: string | null
          views: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "meta_media_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "meta_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_media_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_org_monthly_cost_byok: {
        Row: {
          cost_usd: number | null
          month: string | null
          organization_id: string | null
          provider: string | null
          tokens: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_org_monthly_cost_managed: {
        Row: {
          cost_usd: number | null
          month: string | null
          organization_id: string | null
          provider: string | null
          tokens: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_org_provider_keys: {
        Row: {
          info: Json | null
          organization_id: string | null
          provider: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "organization_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_list_pipeline_stages: {
        Args: { p_org_id: string }
        Returns: {
          id: string
          name: string
          order_index: number
          type: string
        }[]
      }
      apply_nammux_contact_address: {
        Args: {
          _address: Json
          _contact_id: string
          _organization_id: string
          _source_event_id: string
          _source_updated_at: string
        }
        Returns: Json
      }
      assign_cs_round_robin: { Args: { _org: string }; Returns: string }
      assign_round_robin:
        | { Args: { _org_id: string }; Returns: string }
        | { Args: { _org_id: string; _queue: string }; Returns: string }
      can_manage_cs_round_robin: { Args: { _org: string }; Returns: boolean }
      can_manage_integrations_in_org: {
        Args: { _org_id: string }
        Returns: boolean
      }
      can_manage_loss_reasons: { Args: { _org: string }; Returns: boolean }
      can_manage_permission_profiles: {
        Args: { _organization_id: string }
        Returns: boolean
      }
      can_manage_teams: { Args: { _org: string }; Returns: boolean }
      can_on_record: {
        Args: { _acao: string; _obj: string; _org: string; _resp: string[] }
        Returns: boolean
      }
      can_receive_cs: {
        Args: { _org: string; _user: string }
        Returns: boolean
      }
      can_review_contact_documents: {
        Args: { _contact_id: string }
        Returns: boolean
      }
      can_user_manage_integrations_in_org: {
        Args: { p_organization_id: string; p_user_id: string }
        Returns: boolean
      }
      can_view_client_portal_chat: { Args: { _org: string }; Returns: boolean }
      cancel_telephony_transfer_workflow: {
        Args: {
          _expected_version: number
          _initiator_user_id: string
          _transfer_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_next_telephony_recipient: {
        Args: {
          _call_id?: string
          _excluded_user_ids?: string[]
          _phone_number_id: string
        }
        Returns: {
          attempt_number: number
          user_id: string
        }[]
      }
      claim_telephony_transfer_target: {
        Args: {
          _call_id: string
          _customer_call_sid: string
          _initiator_user_id: string
          _original_agent_call_sid?: string
          _queue_name: string
          _target_user_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_telephony_transfer_target_v2: {
        Args: {
          _call_id: string
          _customer_call_sid: string
          _initiator_user_id: string
          _original_agent_call_sid: string
          _queue_name: string
          _request_id: string
          _target_user_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      clear_thread_reply_endpoint_pref: {
        Args: { _thread_id: string }
        Returns: undefined
      }
      close_conversations_after_loss_v1: {
        Args: { _opportunity_ids: string[]; _organization_id: string }
        Returns: number
      }
      commercial_apply_preview: {
        Args: { p_items: Json; p_org: string }
        Returns: Json
      }
      commercial_backfill: {
        Args: {
          p_from: string
          p_limit?: number
          p_offset?: number
          p_org: string
          p_to: string
        }
        Returns: Json
      }
      commercial_can_read: {
        Args: { p_id: string; p_org: string; p_type: string }
        Returns: boolean
      }
      commercial_capture: {
        Args: {
          p_at: string
          p_channel: string
          p_contact: string
          p_endpoint?: string
          p_evidence?: Json
          p_first: boolean
          p_key: string
          p_message?: string
          p_opportunity: string
          p_org: string
          p_text?: string
          p_verified: boolean
        }
        Returns: string
      }
      commercial_clean: { Args: { p: string }; Returns: string }
      commercial_configure: {
        Args: { p_action: string; p_data?: Json; p_org: string }
        Returns: Json
      }
      commercial_correct: {
        Args: {
          p_campaign: string
          p_event?: string
          p_id: string
          p_org: string
          p_origin: string
          p_reason: string
          p_type: string
        }
        Returns: boolean
      }
      commercial_entity_origin: {
        Args: { p_id: string; p_org: string; p_type: string }
        Returns: Json
      }
      commercial_filtered_records: {
        Args: { p_filters?: Json; p_org: string; p_type: string }
        Returns: {
          amount: number
          campaign_id: string
          campaign_name: string
          created_at: string
          currency: string
          entity_id: string
          origin_id: string
          origin_name: string
          record: Json
          stage_id: string
          status: string
        }[]
      }
      commercial_has_permission: {
        Args: { p_org: string; p_permission: string }
        Returns: boolean
      }
      commercial_history_run_batch: {
        Args: { p_limit?: number; p_org: string }
        Returns: Json
      }
      commercial_history_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      commercial_import_history: {
        Args: {
          p_from: string
          p_limit?: number
          p_offset?: number
          p_org: string
          p_to: string
        }
        Returns: number
      }
      commercial_inherit_contact_opportunities: {
        Args: { p_contact: string; p_org: string }
        Returns: number
      }
      commercial_match_message: {
        Args: { p_endpoint?: string; p_org: string; p_text: string }
        Returns: Json
      }
      commercial_message_evidence: { Args: { p_metadata: Json }; Returns: Json }
      commercial_normalize: { Args: { p_text: string }; Returns: string }
      commercial_process_event: {
        Args: { p_enrich?: boolean; p_event: string }
        Returns: Json
      }
      commercial_queue_history: { Args: { p_org: string }; Returns: undefined }
      commercial_records: {
        Args: {
          p_filters?: Json
          p_grouped?: boolean
          p_limit?: number
          p_offset?: number
          p_org: string
          p_type: string
        }
        Returns: Json
      }
      commercial_recover_contact: {
        Args: { p_contact: string; p_org: string }
        Returns: number
      }
      commercial_report: {
        Args: { p_filters?: Json; p_org: string }
        Returns: Json
      }
      commercial_resolve_event: { Args: { p_event: string }; Returns: Json }
      commercial_seed_org: { Args: { p_org: string }; Returns: undefined }
      commercial_write_attribution: {
        Args: {
          p_channel: string
          p_enrich?: boolean
          p_event: string
          p_id: string
          p_manual?: boolean
          p_org: string
          p_reason: string
          p_result: Json
          p_type: string
        }
        Returns: boolean
      }
      conversation_analysis_candidates: {
        Args: {
          p_days: number
          p_lost: number
          p_org: string
          p_seed: string
          p_won: number
        }
        Returns: {
          closed_at: string
          contact_id: string
          opened_at: string
          opportunity_id: string
          outcome: string
          owner_user_id: string
          stage_before_close: string
        }[]
      }
      conversation_analysis_messages: {
        Args: { p_opportunity_ids: string[]; p_org: string }
        Returns: {
          content: string
          direction: string
          is_template: boolean
          media_type: string
          opportunity_id: string
          sender_agent_id: string
          sender_type: string
          sender_user_id: string
          sent_at: string
          transcript: string
        }[]
      }
      correct_opportunity_loss_v1: {
        Args: {
          _description: string
          _detail_id: string
          _opportunity_id: string
          _organization_id: string
          _reason_id: string
        }
        Returns: Json
      }
      count_custom_fields_for_org: {
        Args: { p_module?: string; p_organization_id: string }
        Returns: number
      }
      cs_round_robin_disable: { Args: { _org: string }; Returns: undefined }
      cs_round_robin_enable: { Args: { _org: string }; Returns: Json }
      cs_round_robin_overview: { Args: { _org: string }; Returns: Json }
      cs_round_robin_preview: { Args: { _org: string }; Returns: number }
      current_user_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_user_managed_org_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      current_user_org_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      evaluate_opportunity_close_internal_v1: {
        Args: { _opportunity_id: string; _organization_id: string }
        Returns: Json
      }
      evaluate_opportunity_close_v1: {
        Args: { _opportunity_id: string; _organization_id: string }
        Returns: Json
      }
      f_unaccent: { Args: { "": string }; Returns: string }
      fn__rec_from_legacy: {
        Args: { kind: string; l: Json; privacy_on: boolean }
        Returns: Json
      }
      fn_agent_claim_lead: { Args: { _org: string }; Returns: string }
      fn_agent_followup_claim: {
        Args: { _limit?: number }
        Returns: {
          agent_id: string
          attempt: number
          contact_id: string
          organization_id: string
          thread_id: string
          total: number
        }[]
      }
      fn_agent_release_thread: {
        Args: { _reason: string; _summary?: string; _thread: string }
        Returns: Json
      }
      fn_agent_should_take: {
        Args: {
          _day_count: number
          _mode: string
          _sequence: number
          _value: number
        }
        Returns: boolean
      }
      fn_build_nammux_contact_payload: {
        Args: { _contact_id: string }
        Returns: Json
      }
      fn_build_opportunity_won_payload: {
        Args: { _opportunity_id: string }
        Returns: Json
      }
      fn_button_apply: { Args: { p_message_id: string }; Returns: Json }
      fn_button_claim_sends: {
        Args: { p_limit?: number }
        Returns: {
          contact_id: string
          event_id: string
          opportunity_id: string
          organization_id: string
          pending_sends: Json
          thread_id: string
        }[]
      }
      fn_button_finish_sends: {
        Args: { p_event_id: string; p_ok: boolean; p_result: Json }
        Returns: undefined
      }
      fn_button_key: { Args: { p_text: string }; Returns: string }
      fn_button_rule_for_message: {
        Args: { p_metadata: Json; p_org: string; p_reply_to: string }
        Returns: {
          actions: Json
          button_text: string
          counts_as_reply: boolean
          rule_id: string
          template_id: string
        }[]
      }
      fn_cadence_claim_sends: {
        Args: { p_limit?: number }
        Returns: {
          send_id: string
        }[]
      }
      fn_cadence_condition_ok: {
        Args: { p_cond: Json; p_contact: string; p_opp: string }
        Returns: boolean
      }
      fn_cadence_end_enrollment: {
        Args: { p_enrollment_id: string; p_reason: string; p_status: string }
        Returns: undefined
      }
      fn_cadence_enroll: {
        Args: {
          p_actor?: string
          p_cadence_id: string
          p_opportunity_id: string
          p_source: string
        }
        Returns: string
      }
      fn_cadence_field_value: {
        Args: { p_contact: string; p_field: string; p_opp: string }
        Returns: Json
      }
      fn_cadence_finish_send: {
        Args: {
          p_message_id?: string
          p_reason?: string
          p_send_id: string
          p_status: string
          p_task_id?: string
        }
        Returns: undefined
      }
      fn_cadence_prepare_send: { Args: { p_send_id: string }; Returns: Json }
      fn_cadence_register_reply: {
        Args: { p_contact: string }
        Returns: number
      }
      fn_cadence_rules: {
        Args: { p_cadence_id: string }
        Returns: {
          daily_limit: number
          org_paused: boolean
          tz: string
          weekly_limit: number
          windows: Json
        }[]
      }
      fn_cadence_step_at: {
        Args: {
          p_base: string
          p_contact: string
          p_opp: string
          p_step: string
          p_tz: string
          p_windows: Json
        }
        Returns: string
      }
      fn_cadence_window_at: {
        Args: { p_ts: string; p_tz: string; p_windows: Json }
        Returns: string
      }
      fn_can_follow_notifications_v1: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      fn_can_user_use_reply_endpoint: {
        Args: {
          _endpoint_id: string
          _organization_id: string
          _user_id: string
        }
        Returns: boolean
      }
      fn_capi_dispatch_event: {
        Args: {
          p_contact_id?: string
          p_event_name: string
          p_opportunity_id?: string
          p_organization_id: string
        }
        Returns: undefined
      }
      fn_capi_event_format: {
        Args: { p_organization_id: string }
        Returns: string
      }
      fn_capi_first_ctwa_clid: {
        Args: { p_contact_id: string; p_organization_id: string }
        Returns: string
      }
      fn_close_conversations_after_loss_internal_v1: {
        Args: { _opportunity_id: string; _org: string }
        Returns: number
      }
      fn_comercial_threads_filtered: {
        Args: { p_filters: Json; p_organization_id: string }
        Returns: {
          is_unread: boolean
          sort_at: string
          thread_id: string
        }[]
      }
      fn_contact_marketing_allowed: {
        Args: { p_channel: string; p_contact_id: string }
        Returns: boolean
      }
      fn_default_inbound_settings: {
        Args: { p_organization_id: string; p_purpose: string }
        Returns: Json
      }
      fn_email_apply_event: {
        Args: {
          p_detail?: string
          p_org: string
          p_provider_id: string
          p_type: string
        }
        Returns: Json
      }
      fn_email_inbound: {
        Args: {
          p_from: string
          p_org: string
          p_provider_id: string
          p_subject: string
          p_text: string
        }
        Returns: Json
      }
      fn_email_oauth_try_lock: { Args: { p_org: string }; Returns: boolean }
      fn_email_unsubscribe: { Args: { p_token: string }; Returns: Json }
      fn_emit_nammux_contact_updated: {
        Args: { _contact_id: string }
        Returns: undefined
      }
      fn_enqueue_nammux_contact_contract_replays_v1: {
        Args: { _document_id: string; _replay_reason?: string }
        Returns: Json
      }
      fn_enqueue_nammux_contact_document_v1: {
        Args: { _document_id: string }
        Returns: number
      }
      fn_feature_flag_enabled: {
        Args: { _flag_key: string; _organization_id?: string }
        Returns: boolean
      }
      fn_get_push_dispatch_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_inbound_archive_dead_letter: {
        Args: { _event_id: string }
        Returns: undefined
      }
      fn_inbound_expire: { Args: { _ttl?: string }; Returns: number }
      fn_inbound_health_summary: {
        Args: { _window?: string }
        Returns: {
          avg_latency_sec: number
          count: number
          integration_slug: string
          p95_latency_sec: number
          status: string
        }[]
      }
      fn_inbound_reap_stuck: { Args: { _timeout?: string }; Returns: number }
      fn_inbound_replay: { Args: { _event_id: string }; Returns: undefined }
      fn_inbound_schedule_retry: {
        Args: { _classification?: string; _error: string; _event_id: string }
        Returns: undefined
      }
      fn_inbound_top_errors: {
        Args: { _limit?: number; _window?: string }
        Returns: {
          count: number
          error_code: string
          last_seen: string
          message: string
        }[]
      }
      fn_is_canonical_sales_thread: {
        Args: { _organization_id: string; _thread_id: string }
        Returns: boolean
      }
      fn_is_sales_eligible_endpoint: {
        Args: { _endpoint_id: string; _organization_id: string }
        Returns: boolean
      }
      fn_log_marketing_attribution_attempt: {
        Args: { _contact_id: string; _org_id: string }
        Returns: string
      }
      fn_mark_opportunity_lost_internal_v1: {
        Args: {
          _actor_type: string
          _actor_user_id: string
          _automation_ref: string
          _close_date: string
          _description: string
          _detail_id: string
          _opportunity_id: string
          _organization_id: string
          _reason_id: string
          _source: string
        }
        Returns: Json
      }
      fn_marketing_attribution_dryrun: {
        Args: Record<PropertyKey, never>
        Returns: {
          ambiguous: number
          eligible_contacts: number
          no_match: number
          organization_id: string
          organization_name: string
          unique_match: number
        }[]
      }
      fn_marketing_attribution_top_conflicts: {
        Args: { _limit?: number; _org_id?: string }
        Returns: {
          ad_names: string
          adset_names: string
          campaign_names: string
          candidate_count: number
          candidate_ids: string[]
          contacts: number
          organization_id: string
          utm_campaign: string
          utm_content: string
          utm_medium: string
          utm_term: string
        }[]
      }
      fn_nammux_notify_owner_v1: {
        Args: {
          _body: string
          _contact_id: string
          _opportunity_id: string
          _organization_id: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      fn_next_loss_code_seq: {
        Args: { _org: string; _scope: string }
        Returns: number
      }
      fn_notification_audience_ok_v1: {
        Args: { _audience: string; _organization_id: string }
        Returns: boolean
      }
      fn_notification_enabled_v1: {
        Args: { _organization_id: string; _type: string; _user_id: string }
        Returns: boolean
      }
      fn_notify_org_admins_v1: {
        Args: {
          _body: string
          _entity_id: string
          _entity_type: string
          _organization_id: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      fn_notify_tasks_due_v1: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_notify_user_v1: {
        Args: {
          _body: string
          _entity_id: string
          _entity_type: string
          _organization_id: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      fn_outbox_dismiss_job: {
        Args: { p_job_id: string; p_reason: string }
        Returns: undefined
      }
      fn_outbox_dlq_by_integration: {
        Args: Record<PropertyKey, never>
        Returns: {
          count: number
          integration_slug: string
          last_error: string
          last_error_at: string
          target_action: string
        }[]
      }
      fn_outbox_health_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_outbox_health_summary_internal: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_outbox_pause_subscription: {
        Args: { p_id: string; p_until: string }
        Returns: undefined
      }
      fn_outbox_resume_subscription: {
        Args: { p_id: string }
        Returns: undefined
      }
      fn_outbox_retry_job: { Args: { p_job_id: string }; Returns: undefined }
      fn_outbox_top_errors: {
        Args: { _limit?: number; _window?: string }
        Returns: {
          count: number
          last_seen: string
          message: string
          sample_integration_slug: string
        }[]
      }
      fn_permissions_from_legacy: {
        Args: { l: Json; privacy_on: boolean; telephony_v2_on: boolean }
        Returns: Json
      }
      fn_permissions_to_legacy: { Args: { p: Json }; Returns: Json }
      fn_push_unread_thread_count: {
        Args: { p_user_id: string }
        Returns: number
      }
      fn_reap_stuck_jobs: {
        Args: { p_threshold_minutes?: number }
        Returns: number
      }
      fn_refresh_sales_journeys: {
        Args: { p_ghost_days?: number; p_organization_id: string }
        Returns: number
      }
      fn_replay_sales_merge_state: {
        Args: { p_audit_ids: string[]; p_baseline: Json }
        Returns: Record<string, unknown>
      }
      fn_resolve_inbound_suggested_assignee: {
        Args: { _endpoint_id: string; _organization_id: string }
        Returns: string
      }
      fn_resolve_loss_choice_v1: {
        Args: {
          _description: string
          _detail_id: string
          _for_person: boolean
          _organization_id: string
          _reason_id: string
        }
        Returns: {
          description: string
          detail_code: string
          detail_id: string
          reason_code: string
          reason_id: string
        }[]
      }
      fn_resolve_marketing_campaign_id: {
        Args: {
          _org_id: string
          _utm_campaign: string
          _utm_content: string
          _utm_medium: string
          _utm_source: string
          _utm_term: string
        }
        Returns: {
          campaign_id: string
          candidate_count: number
          candidate_ids: string[]
          match_kind: string
        }[]
      }
      fn_revoke_auth_sessions: {
        Args: { _auth_user_id: string }
        Returns: undefined
      }
      fn_schedule_retry: {
        Args: { p_error: string; p_job_id: string }
        Returns: undefined
      }
      fn_scheduler_health_summary: { Args: { _window?: string }; Returns: Json }
      fn_sync_nammux_subscription: {
        Args: { p_org_id: string }
        Returns: undefined
      }
      fn_thread_context_preview: {
        Args: { _created: string; _endpoint: string }
        Returns: string
      }
      fn_wa_block_recovery_candidates: {
        Args: { p_oi: string; p_since: string; p_until: string }
        Returns: {
          agent_id: string
          contact_id: string
          last_in: string
          organization_id: string
          thread_id: string
          thread_status: string
          with_agent: boolean
        }[]
      }
      get_dashboard_stats: {
        Args: {
          p_days_ago?: number
          p_organization_id: string
          p_owner_user_id?: string
        }
        Returns: Json
      }
      get_default_queue_for_thread: {
        Args: { _thread_id: string }
        Returns: {
          queue: string
          suggested_user_id: string
        }[]
      }
      get_home_dashboard_stats: {
        Args: {
          p_from: string
          p_from_day: string
          p_organization_id: string
          p_owner_user_id?: string
          p_prev_from?: string
          p_prev_from_day?: string
          p_prev_to?: string
          p_prev_to_day?: string
          p_to: string
          p_to_day: string
          p_tz?: string
        }
        Returns: Json
      }
      get_home_dashboard_stats_core: {
        Args: {
          p_from: string
          p_from_day: string
          p_organization_id: string
          p_owner_user_id: string
          p_prev_from?: string
          p_prev_from_day?: string
          p_prev_to?: string
          p_prev_to_day?: string
          p_self_user_id: string
          p_to: string
          p_to_day: string
          p_tz: string
          p_view_all: boolean
        }
        Returns: Json
      }
      get_internal_function_auth_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_marketing_ad_performance: {
        Args: {
          p_campaign_id?: string
          p_from?: string
          p_limit?: number
          p_organization_id: string
          p_search?: string
          p_status?: string
          p_to?: string
        }
        Returns: {
          ad_id: string
          ad_name: string
          ad_status: string
          adset_name: string
          cac_brl: number
          campaign_id: string
          campaign_name: string
          clicks: number
          conversations_started: number
          cpl_real_brl: number
          creative_body: string
          creative_headline: string
          creative_thumbnail_url: string
          ctr_basis_points: number
          destination_url: string
          first_lead_at: string
          impressions: number
          last_insight_date: string
          last_lead_at: string
          lead_to_opp_pct: number
          leads_total: number
          marketing_campaign_id: string
          opp_to_won_pct: number
          opps_lost: number
          opps_open: number
          opps_total: number
          opps_won: number
          organization_id: string
          pipeline_value_brl: number
          revenue_won_brl: number
          roas: number
          spend_brl: number
        }[]
      }
      get_marketing_overview_attribution: {
        Args: { p_from: string; p_org: string; p_to: string }
        Returns: Json
      }
      get_meta_ads_settings: {
        Args: { p_org_id: string }
        Returns: {
          ad_account_id: string
          feature_ads_manager_sync: boolean
          is_connected: boolean
        }[]
      }
      get_meta_credentials: {
        Args: { p_org_id: string }
        Returns: {
          ad_account_id: string
          business_id: string
          feature_ads_manager_sync: boolean
          feature_capi_send_events: boolean
          feature_lead_ads_sync: boolean
          is_connected: boolean
          last_token_check_at: string
          last_token_check_error: string
          meta_user_id: string
          meta_user_name: string
          page_id: string
          pixel_id: string
          raw_config_values: Json
          raw_connected_account: Json
          send_lead_events: boolean
          send_purchase_events: boolean
          source: string
          system_user_token_encrypted: string
          whatsapp_business_account_id: string
        }[]
      }
      get_opportunities_by_stage:
        | {
            Args: { p_limit_per_stage?: number; p_organization_id: string }
            Returns: Json
          }
        | {
            Args: {
              p_close_date_from?: string
              p_close_date_to?: string
              p_created_from?: string
              p_created_to?: string
              p_include_no_owner?: boolean
              p_limit_per_stage?: number
              p_max_amount?: number
              p_min_amount?: number
              p_no_close_date?: boolean
              p_organization_id: string
              p_owner_ids?: string[]
              p_stage_ids?: string[]
              p_tag_ids?: string[]
            }
            Returns: Json
          }
      get_opportunity_stage_counts: {
        Args: { org_id: string }
        Returns: {
          opportunity_count: number
          stage_id: string
          total_amount: number
        }[]
      }
      get_sales_dashboard_stats: {
        Args: {
          p_from: string
          p_from_day: string
          p_organization_id: string
          p_owner_user_id?: string
          p_prev_from?: string
          p_prev_from_day?: string
          p_prev_to?: string
          p_prev_to_day?: string
          p_to: string
          p_to_day: string
          p_tz?: string
        }
        Returns: Json
      }
      get_sales_dashboard_stats_core: {
        Args: {
          p_from: string
          p_from_day: string
          p_organization_id: string
          p_owner_user_id?: string
          p_prev_from?: string
          p_prev_from_day?: string
          p_prev_to?: string
          p_prev_to_day?: string
          p_to: string
          p_to_day: string
          p_tz?: string
        }
        Returns: Json
      }
      get_service_dashboard_stats: {
        Args: { p_from: string; p_org: string; p_owner?: string; p_to: string }
        Returns: {
          avg_first_response_seconds: number
          avg_response_seconds: number
          contacts_count: number
          resolved_count: number
          total_count: number
        }[]
      }
      get_service_worst_responses: {
        Args: {
          p_from: string
          p_kind?: string
          p_limit?: number
          p_org: string
          p_owner?: string
          p_to: string
        }
        Returns: {
          contact_id: string
          contact_name: string
          id: string
          inbound_at: string
          max_seconds: number
          median_seconds: number
          outbound_at: string
          p90_seconds: number
          response_seconds: number
          thread_id: string
          total_count: number
          user_id: string
          user_name: string
        }[]
      }
      grant_user_reply_endpoint: {
        Args: {
          _endpoint_id: string
          _organization_id: string
          _user_id: string
        }
        Returns: string
      }
      handle_user_signup: {
        Args: {
          p_email: string
          p_full_name: string
          p_locale?: string
          p_organization_name: string
          p_timezone?: string
        }
        Returns: Json
      }
      has_org_role: {
        Args: { _org_id: string; _role: string; _user_id: string }
        Returns: boolean
      }
      hold_telephony_call: {
        Args: {
          _call_id: string
          _customer_call_sid: string
          _initiator_user_id: string
          _original_agent_call_sid: string
          _queue_name: string
          _request_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      intelligence_detect_ghosting_v1: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      intelligence_fire_all_now: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      intelligence_reap_stale_jobs: {
        Args: { p_max_reclaims?: number; p_stale_minutes?: number }
        Returns: {
          killed: number
          reclaimed: number
        }[]
      }
      is_admin_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_org_admin: { Args: { _org_id: string }; Returns: boolean }
      is_org_system_admin: { Args: { _org: string }; Returns: boolean }
      is_valid_cnpj: { Args: { _value: string }; Returns: boolean }
      is_valid_cpf: { Args: { _value: string }; Returns: boolean }
      kairos_db_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      kairos_diagnose: { Args: Record<PropertyKey, never>; Returns: Json }
      kairos_table_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      list_entity_documents_v1: {
        Args: {
          _contact_id?: string
          _opportunity_id?: string
          _organization_id: string
        }
        Returns: Json
      }
      list_loss_reason_options_v1: {
        Args: { _organization_id: string }
        Returns: Json
      }
      list_loss_stage_rule_issues_v1: {
        Args: { _organization_id: string }
        Returns: Json
      }
      loss_code_letters: { Args: { _n: number }; Returns: string }
      loss_detail_is_used: { Args: { _detail_id: string }; Returns: boolean }
      loss_reason_is_used: { Args: { _reason_id: string }; Returns: boolean }
      loss_reason_usage_v1: {
        Args: { _organization_id: string }
        Returns: Json
      }
      loss_settings_internal_v1: {
        Args: { _org: string }
        Returns: {
          detail_mode: string
          reason_required: boolean
        }[]
      }
      loss_stage_rule_detail_v1: {
        Args: { _stage_id: string }
        Returns: string
      }
      loss_suggestion_stats_v1: {
        Args: { _days?: number; _organization_id: string }
        Returns: Json
      }
      mark_opportunities_lost_batch_v1: {
        Args: {
          _close_date: string
          _description: string
          _detail_id: string
          _opportunity_ids: string[]
          _organization_id: string
          _reason_id: string
          _source: string
        }
        Returns: Json
      }
      mark_opportunity_lost_v1: {
        Args: {
          _close_date: string
          _description: string
          _detail_id: string
          _opportunity_id: string
          _organization_id: string
          _reason_id: string
          _source: string
        }
        Returns: Json
      }
      marketing_ad_entity_ids: {
        Args: { p_campaign: string; p_type: string }
        Returns: string[]
      }
      marketing_attributed_contacts: {
        Args: { p_org: string }
        Returns: {
          campaign_id: string
          contact_id: string
        }[]
      }
      marketing_attributed_opportunities: {
        Args: { p_org: string }
        Returns: {
          campaign_id: string
          opportunity_id: string
        }[]
      }
      merge_message_threads: {
        Args: { p_batch: string; p_loser: string; p_winner: string }
        Returns: undefined
      }
      merge_sales_threads: {
        Args: { p_batch: string; p_loser: string; p_winner: string }
        Returns: undefined
      }
      my_perms_v2: { Args: { _org: string }; Returns: Json }
      my_team_user_ids: { Args: { _org: string }; Returns: string[] }
      nammux_after_interview_rejection: {
        Args: { _request_id: string }
        Returns: undefined
      }
      nammux_after_process_event: {
        Args: { _change: string; _process_event_id: string; _reason: string }
        Returns: undefined
      }
      nammux_after_process_finance: {
        Args: { _finance_id: string; _reason: string; _transition: string }
        Returns: undefined
      }
      nammux_after_process_movement: {
        Args: { _movement_id: string; _reason: string }
        Returns: undefined
      }
      nammux_apply_client_notice: {
        Args: {
          _data: Json
          _event_id: string
          _occurred_at?: string
          _organization_id: string
        }
        Returns: Json
      }
      nammux_apply_interview_rejection: {
        Args: {
          _data: Json
          _event_id: string
          _occurred_at?: string
          _organization_id: string
        }
        Returns: Json
      }
      nammux_apply_process_event: {
        Args: {
          _data: Json
          _event_id: string
          _occurred_at?: string
          _organization_id: string
        }
        Returns: Json
      }
      nammux_apply_process_finance: {
        Args: {
          _data: Json
          _event_id: string
          _occurred_at?: string
          _organization_id: string
        }
        Returns: Json
      }
      nammux_apply_process_movement: {
        Args: {
          _data: Json
          _event_id: string
          _occurred_at?: string
          _organization_id: string
        }
        Returns: Json
      }
      nammux_can_manage_notices: {
        Args: { _organization_id: string }
        Returns: boolean
      }
      nammux_claim_notices: {
        Args: { _limit?: number }
        Returns: {
          approved_at: string | null
          approved_by_user_id: string | null
          attempts: number
          channel: string | null
          contact_id: string
          created_at: string
          dedup_key: string
          expires_at: string | null
          id: string
          kind: string
          last_error: string | null
          locked_at: string | null
          message_id: string | null
          next_attempt_at: string | null
          opportunity_id: string | null
          organization_id: string
          payload: Json | null
          rejected_reason: string | null
          send_at: string
          sent_at: string | null
          source_reason: string
          status: string
          status_reason: string | null
          subject_id: string
          subject_root: string | null
          subject_start_at: string | null
          subject_type: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "nammux_notices"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      nammux_contact_contract_audit_v1: {
        Args: { _organization_id: string }
        Returns: Json
      }
      nammux_contact_contract_backfill_v1: {
        Args: { _apply?: boolean; _organization_id: string }
        Returns: Json
      }
      nammux_finance_upsert: {
        Args: {
          _event_id: string
          _external_process_id: string
          _kind: string
          _opportunity_id: string
          _organization_id: string
          _reason: string
          _subject: Json
          _version: number
        }
        Returns: string[]
      }
      nammux_hearing_mentions: {
        Args: { _ref: string; _text: string }
        Returns: {
          dia: string
          hora: string
        }[]
      }
      nammux_hearing_notice_check: {
        Args: { _days?: number; _organization_id: string }
        Returns: {
          cnj: string
          contact_id: string
          contact_name: string
          event_day: string
          event_hour: string
          kind: string
          last_outbound_at: string
          modality: string
          opportunity_id: string
          start_at: string
          subtype: string
          timezone: string
          told_at: string
          told_day: string
          told_hour: string
        }[]
      }
      nammux_inbound_receipt: {
        Args: {
          _event_id: string
          _event_type: string
          _occurred_at: string
          _opportunity_id: string
          _organization_id: string
          _summary: Json
        }
        Returns: boolean
      }
      nammux_interview_confirm_from_agenda: {
        Args: { _process_event_id: string }
        Returns: number
      }
      nammux_interview_outreach_plan: {
        Args: { _new_quota: number; _organization_id: string }
        Returns: Json
      }
      nammux_interview_outreach_stats: {
        Args: { _organization_id: string }
        Returns: Json
      }
      nammux_interview_outreach_step: {
        Args: { _attempt: number }
        Returns: {
          day_offset: number
          kind: string
        }[]
      }
      nammux_interview_outreach_template_ok: {
        Args: { _kind: string; _organization_id: string }
        Returns: boolean
      }
      nammux_interview_still_waiting: {
        Args: { _opportunity_id: string; _organization_id: string }
        Returns: boolean
      }
      nammux_interview_waiting_status: {
        Args: { _status: string }
        Returns: boolean
      }
      nammux_notice_clamp: { Args: { _at: string }; Returns: string }
      nammux_notice_decide: {
        Args: { _approve: boolean; _notice_id: string; _reason?: string }
        Returns: string
      }
      nammux_notice_defer: {
        Args: { _at: string; _no_later_than?: string }
        Returns: string
      }
      nammux_notice_enqueue: {
        Args: {
          _contact_id: string
          _dedup_key: string
          _expires_at: string
          _kind: string
          _opportunity_id: string
          _organization_id: string
          _send_at: string
          _source_reason: string
          _subject_id: string
          _subject_root: string
          _subject_start_at: string
          _subject_type: string
        }
        Returns: string
      }
      nammux_notice_finish: {
        Args: {
          _channel?: string
          _message_id?: string
          _notice_id: string
          _outcome: string
          _reason?: string
        }
        Returns: string
      }
      nammux_notice_reap: { Args: Record<PropertyKey, never>; Returns: Json }
      nammux_notice_rule: {
        Args: { _kind: string; _organization_id: string }
        Returns: {
          enabled: boolean
          requires_approval: boolean
        }[]
      }
      nammux_plan_event_notices: {
        Args: { _change: string; _process_event_id: string; _reason: string }
        Returns: number
      }
      nammux_request_interview: {
        Args: {
          _contact_id: string
          _end_at?: string
          _opportunity_id: string
          _organization_id: string
          _start_at: string
          _thread_id: string
        }
        Returns: Json
      }
      normalize_identity_digits: { Args: { _value: string }; Returns: string }
      normalize_phone_br: { Args: { phone_input: string }; Returns: string }
      notification_follows_list_v1: {
        Args: { _organization_id: string }
        Returns: {
          avatar_url: string
          detail: string
          following: boolean
          name: string
          target_id: string
          target_type: string
        }[]
      }
      notification_follows_set_v1: {
        Args: {
          _follow: boolean
          _organization_id: string
          _target_id: string
          _target_type: string
        }
        Returns: undefined
      }
      notification_preferences_list_v1: {
        Args: { _organization_id: string }
        Returns: {
          default_enabled: boolean
          description: string
          enabled: boolean
          group_key: string
          key: string
          label: string
          module_key: string
          module_label: string
          sort_order: number
        }[]
      }
      notification_preferences_set_v1: {
        Args: { _enabled: boolean; _key: string; _organization_id: string }
        Returns: undefined
      }
      notifications_center_list_v1: {
        Args: { _limit?: number; _organization_id: string }
        Returns: {
          about_user_id: string | null
          body: string | null
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          organization_id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      notifications_center_mark_all_read_v1: {
        Args: { _organization_id: string }
        Returns: number
      }
      notifications_center_unread_count_v1: {
        Args: { _organization_id: string }
        Returns: number
      }
      oportunidade_desvincular_empresa_v1: {
        Args: { _id: string }
        Returns: boolean
      }
      oportunidade_vincular_empresa_v1: {
        Args: {
          _cnpj: string
          _dados?: Json
          _opportunity_id: string
          _role_code: string
          _source?: string
          _source_document_id?: string
        }
        Returns: Json
      }
      org_widget_enabled: {
        Args: { _key: string; _org: string }
        Returns: boolean
      }
      pc_can_view_classification: {
        Args: { _org: string; _seller: string }
        Returns: boolean
      }
      pc_dashboard_commissions: {
        Args: { _from: string; _org: string; _seller?: string; _to: string }
        Returns: Json
      }
      pc_decide_correction: {
        Args: {
          _manager: string
          _opp: string
          _org: string
          _reason: string
          _release: boolean
        }
        Returns: Json
      }
      pc_discard_draft: { Args: { _org: string }; Returns: boolean }
      pc_has_flag: { Args: { _org: string; _path: string[] }; Returns: boolean }
      pc_pending_corrections: { Args: { _org: string }; Returns: Json }
      pc_pode_ver_outros: { Args: { _org: string }; Returns: boolean }
      pc_publish_calibration: {
        Args: {
          _actor: string
          _expected_updated_at: string
          _note: string
          _org: string
        }
        Returns: Json
      }
      pc_record_certification: {
        Args: {
          _actor: string
          _changed: string[]
          _external_actor: string
          _external_event_id: string
          _input: Json
          _note: string
          _opp: string
          _org: string
          _redo: boolean
          _result: Json
          _source: string
        }
        Returns: Json
      }
      pc_record_classification: {
        Args: {
          _calibration_id: string
          _input: Json
          _key: string
          _motor_version: string
          _opp: string
          _org: string
          _result: Json
          _seller: string
        }
        Returns: Json
      }
      pc_report: {
        Args: {
          _band?: string
          _from: string
          _in_review?: boolean
          _limit?: number
          _offset?: number
          _org: string
          _seller?: string
          _statuses?: string[]
          _to: string
          _version?: number
        }
        Returns: Json
      }
      pc_report_detail: { Args: { _id: string }; Returns: Json }
      pc_report_export: {
        Args: {
          _band?: string
          _from: string
          _in_review?: boolean
          _org: string
          _seller?: string
          _statuses?: string[]
          _to: string
          _version?: number
        }
        Returns: Json
      }
      pc_request_correction: {
        Args: { _opp: string; _org: string; _seller: string }
        Returns: Json
      }
      pc_required_for_won: { Args: { _org: string }; Returns: boolean }
      pc_save_draft: {
        Args: {
          _actor: string
          _content: Json
          _expected_updated_at: string
          _motor_version: string
          _org: string
        }
        Returns: Json
      }
      pc_update_settings: {
        Args: { _limit_per_opportunity: number; _org: string }
        Returns: Json
      }
      pc_user_perms: { Args: { _org: string; _user: string }; Returns: Json }
      perms_v2_for_user: {
        Args: { _org: string; _user: string }
        Returns: Json
      }
      plamev_material_enviado: { Args: { p_id: string }; Returns: boolean }
      plamev_material_excluir: { Args: { p_id: string }; Returns: string }
      populate_communication_endpoints_from_v2_senders: {
        Args: Record<PropertyKey, never>
        Returns: {
          inserted: number
          scanned_integrations: number
          updated: number
        }[]
      }
      promote_session_to_contact: {
        Args: { p_session_id: string }
        Returns: string
      }
      provision_line_endpoint: {
        Args: {
          p_address: string
          p_assigned_user_id?: string
          p_display_name?: string
          p_instance_name?: string
          p_line_id: string
          p_organization_id: string
          p_provider: string
          p_purpose: string
        }
        Returns: Json
      }
      provision_line_endpoint_core: {
        Args: {
          p_actor_override: string
          p_address: string
          p_assigned_user_id?: string
          p_display_name?: string
          p_external_account_id?: string
          p_instance_name?: string
          p_line_id: string
          p_organization_id: string
          p_provider: string
          p_purpose: string
          p_sender_sid?: string
        }
        Returns: Json
      }
      provision_line_endpoint_twilio_verified: {
        Args: {
          p_actor_user_id: string
          p_address: string
          p_assigned_user_id?: string
          p_display_name?: string
          p_external_account_id?: string
          p_line_id: string
          p_organization_id: string
          p_purpose: string
          p_sender_sid: string
        }
        Returns: Json
      }
      provision_sales_endpoint: {
        Args: {
          p_address: string
          p_display_name?: string
          p_instance_name?: string
          p_line_id: string
          p_organization_id: string
          p_provider: string
        }
        Returns: Json
      }
      prune_intelligence_worker_runs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      rbac_check: {
        Args: {
          _acao: string
          _obj: string
          _org: string
          _resp: string[]
          ctx: Json
        }
        Returns: boolean
      }
      rbac_ctx: { Args: Record<PropertyKey, never>; Returns: Json }
      rbac_flag: {
        Args: { _org: string; _path: string[]; ctx: Json }
        Returns: boolean
      }
      rbac_full_perms: { Args: Record<PropertyKey, never>; Returns: Json }
      rbac_thread_obj: { Args: { _bc: string }; Returns: string }
      rbac_v2_backfill: {
        Args: { _org?: string; _recompute?: boolean }
        Returns: number
      }
      rbac_v2_delete_profile: {
        Args: { _profile: string; _target: string }
        Returns: number
      }
      rbac_v2_enabled: { Args: { _org: string }; Returns: boolean }
      rbac_v2_global_on: { Args: Record<PropertyKey, never>; Returns: boolean }
      rbac_v2_on: { Args: { _org: string }; Returns: boolean }
      rbac_v2_org_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      rbac_v2_set_global: { Args: { _on: boolean }; Returns: undefined }
      reassign_thread: {
        Args: { _reason?: string; _thread_id: string; _to_user_id: string }
        Returns: Json
      }
      reclaim_telephony_transfer_target: {
        Args: { _initiator_user_id: string; _transfer_id: string }
        Returns: boolean
      }
      reclaim_telephony_transfer_target_v2: {
        Args: {
          _expected_version: number
          _initiator_user_id: string
          _transfer_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reclaim_telephony_transfer_target_v3: {
        Args: {
          _expected_version: number
          _initiator_user_id: string
          _target_user_id?: string
          _transfer_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      record_failed_admin_login: {
        Args: { p_email: string; p_ip: string }
        Returns: undefined
      }
      recover_stale_job_items: {
        Args: { _job_id: string }
        Returns: {
          exhausted: number
          recovered: number
        }[]
      }
      release_telephony_transfer_reservations: {
        Args: { _transfer_id: string }
        Returns: undefined
      }
      release_worker_lease: {
        Args: { p_holder: string; p_name: string }
        Returns: undefined
      }
      reopen_opportunity_v1: {
        Args: {
          _opportunity_id: string
          _organization_id: string
          _source: string
        }
        Returns: Json
      }
      replace_document_single_v1: {
        Args: {
          _bucket?: string
          _content_hash: string
          _display_name?: string
          _expires_at?: string
          _file_name: string
          _mime_type: string
          _old_id: string
          _original_file_name: string
          _reference_date?: string
          _reference_end_date?: string
          _reference_month?: string
          _size_bytes: number
          _storage_path: string
          _uploaded_by: string
        }
        Returns: string
      }
      reserve_telephony_transfer_target: {
        Args: {
          _expected_version: number
          _initiator_user_id: string
          _target_user_id: string
          _transfer_id: string
        }
        Returns: {
          active_user_id: string | null
          call_id: string
          client_request_id: string | null
          completed_at: string | null
          consult_parent_call_sid: string | null
          consult_target_call_sid: string | null
          consultation_sequence: number
          created_at: string
          customer_call_sid: string
          customer_queued_at: string | null
          failure_reason: string | null
          id: string
          initiated_by_user_id: string
          organization_id: string
          original_agent_call_sid: string | null
          provider: string
          provider_cleanup_pending: boolean
          provider_queue_sid: string | null
          queue_name: string
          result: string | null
          started_at: string
          state: string
          target_answered_at: string | null
          target_user_id: string | null
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "call_transfers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reset_admin_login_attempts: {
        Args: { p_admin_id: string }
        Returns: undefined
      }
      resolve_communication_endpoint: {
        Args: { _address: string; _channel: string; _organization_id: string }
        Returns: string
      }
      revoke_user_reply_endpoint: {
        Args: {
          _endpoint_id: string
          _organization_id: string
          _user_id: string
        }
        Returns: undefined
      }
      rotate_messaging_line_endpoint: {
        Args: { p_endpoint_id: string; p_line_id: string; p_reason?: string }
        Returns: Json
      }
      rpc_ad_referral_text: {
        Args: { _org: string; _source_id: string }
        Returns: string
      }
      rpc_agent_distribution_stats: {
        Args: { _days?: number; _org: string }
        Returns: Json
      }
      rpc_ai_spend_summary: {
        Args: { p_org: string }
        Returns: {
          action: string
          calls: number
          calls_without_cost: number
          cost_usd: number
          provider: string
        }[]
      }
      rpc_apply_message_edit_v1: {
        Args: {
          p_edit_key_id: string
          p_expected_content: string
          p_expected_edit_count: number
          p_message_id: string
          p_new_content: string
          p_provider: string
          p_response: Json
          p_user_id: string
        }
        Returns: Json
      }
      rpc_byok_cost_since: {
        Args: { p_from: string; p_organization_id: string; p_provider: string }
        Returns: number
      }
      rpc_cadence_enroll_v1: {
        Args: { p_cadence_id: string; p_opportunity_id: string }
        Returns: Json
      }
      rpc_cadence_enrollment_action_v1: {
        Args: { p_action: string; p_enrollment_id: string }
        Returns: Json
      }
      rpc_cadence_report_v1: {
        Args: { p_days?: number; p_org: string }
        Returns: Json
      }
      rpc_change_contact_owner_v1: {
        Args: {
          p_contact_id: string
          p_new_owner: string
          p_opportunities?: boolean
          p_threads?: boolean
        }
        Returns: Json
      }
      rpc_claim_inbound_events: {
        Args: {
          _batch_size?: number
          _integration_slug?: string
          _worker_id?: string
        }
        Returns: {
          aggregate_id: string | null
          aggregate_type: string | null
          claimed_at: string | null
          claimed_by: string | null
          correlation_id: string | null
          dead_letter_reason: string | null
          error_classification: string | null
          event_version: number
          expires_at: string
          external_id: string | null
          handler_key: string | null
          headers: Json | null
          http_method: string | null
          id: string
          idempotency_key: string | null
          integration_slug: string
          last_attempt_at: string | null
          max_attempts: number
          next_run_at: string | null
          organization_id: string | null
          parse_attempts: number
          parser_function: string | null
          parser_version: number | null
          process_error: string | null
          process_status: string
          processed_at: string | null
          raw_headers: Json | null
          raw_payload: NonNullable<Json>
          received_at: string
          replay_count: number
          request_path: string | null
          resulting_contact_id: string | null
          resulting_message_id: string | null
          resulting_opportunity_id: string | null
          retry_count: number
          sequence_number: number | null
          shadow_mode: boolean
          signature_algo: string | null
          signature_valid: boolean | null
          source_event: string
          source_ip: unknown
          trace_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_inbound_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_claim_inbound_shadow_events: {
        Args: {
          _batch_size?: number
          _claim_ttl?: string
          _handler_key?: string
          _integration_slug?: string
          _worker_id?: string
        }
        Returns: {
          aggregate_id: string | null
          aggregate_type: string | null
          claimed_at: string | null
          claimed_by: string | null
          correlation_id: string | null
          dead_letter_reason: string | null
          error_classification: string | null
          event_version: number
          expires_at: string
          external_id: string | null
          handler_key: string | null
          headers: Json | null
          http_method: string | null
          id: string
          idempotency_key: string | null
          integration_slug: string
          last_attempt_at: string | null
          max_attempts: number
          next_run_at: string | null
          organization_id: string | null
          parse_attempts: number
          parser_function: string | null
          parser_version: number | null
          process_error: string | null
          process_status: string
          processed_at: string | null
          raw_headers: Json | null
          raw_payload: NonNullable<Json>
          received_at: string
          replay_count: number
          request_path: string | null
          resulting_contact_id: string | null
          resulting_message_id: string | null
          resulting_opportunity_id: string | null
          retry_count: number
          sequence_number: number | null
          shadow_mode: boolean
          signature_algo: string | null
          signature_valid: boolean | null
          source_event: string
          source_ip: unknown
          trace_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_inbound_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_claim_integration_jobs: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          completed_at: string | null
          created_at: string
          event_id: string
          external_response: Json | null
          id: string
          idempotency_key: string
          integration_slug: string
          last_error: string | null
          last_error_at: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          payload: NonNullable<Json>
          started_at: string | null
          status: string
          subscription_id: string
          target_action: string
        }[]
        SetofOptions: {
          from: "*"
          to: "integration_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_claim_intelligence_jobs: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          completed_at: string | null
          created_at: string
          external_response: Json | null
          id: string
          idempotency_key: string
          last_error: string | null
          last_error_at: string | null
          last_reclaim_at: string | null
          last_reclaim_reason: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          payload: NonNullable<Json>
          reclaim_count: number
          started_at: string | null
          status: string
          target_action: string
        }[]
        SetofOptions: {
          from: "*"
          to: "intelligence_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_claim_push_delivery_jobs: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          body: string | null
          business_context: string | null
          completed_at: string | null
          created_at: string
          exclude_push_token: string | null
          id: string
          kind: string
          last_error: string | null
          last_error_at: string | null
          message_id: string | null
          next_attempt_at: string
          organization_id: string
          payload: Json | null
          recipient_user_id: string
          status: string
          target_url: string | null
          thread_id: string | null
          title: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "push_delivery_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_configure_cpf_registry: {
        Args: {
          p_documented_purpose?: string
          p_enabled: boolean
          p_organization_id: string
          p_privacy_notice_confirmed?: boolean
        }
        Returns: {
          cpf_lookup_enabled: boolean
          documented_purpose: string | null
          enabled_at: string | null
          enabled_by_user_id: string | null
          organization_id: string
          privacy_notice_updated_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "registry_provider_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      rpc_count_message_threads_v2: {
        Args: { p_filters?: Json; p_organization_id: string }
        Returns: number
      }
      rpc_create_meta_oauth_connection: {
        Args: {
          p_ciphertext: string
          p_meta: Json
          p_org: string
          p_user: string
        }
        Returns: string
      }
      rpc_deactivate_push_token: {
        Args: { p_expo_push_token: string }
        Returns: boolean
      }
      rpc_dismiss_integration_job: {
        Args: { p_job_id: string }
        Returns: undefined
      }
      rpc_get_message_threads_by_ids: {
        Args: { p_organization_id: string; p_thread_ids: string[] }
        Returns: {
          agent_typing: boolean
          assigned_user_id: string
          assigned_user_name: string
          awaiting_button_response: boolean
          channel: string
          contact_id: string
          contact_name: string
          contact_phone: string
          created_at: string
          id: string
          is_unread: boolean
          last_inbound_at: string
          last_message_at: string
          last_message_content: string
          last_message_direction: string
          last_message_id: string
          needs_human_attention: boolean
          status: string
          subject: string
          updated_at: string
          whatsapp_last_inbound_at: string
        }[]
      }
      rpc_inactive_members_portfolio_v1: {
        Args: { p_organization_id: string }
        Returns: {
          contacts: number
          opportunities: number
          threads: number
          user_id: string
        }[]
      }
      rpc_inbox_agent_stats: {
        Args: { p_organization_id: string; p_since: string }
        Returns: Json
      }
      rpc_inbox_queue_counts: {
        Args: {
          p_assigned_user_id: string
          p_include_service_endpoints: boolean
          p_only_mine: boolean
          p_organization_id: string
          p_resolved_since: string
        }
        Returns: {
          active: number
          resolved_today: number
          waiting: number
        }[]
      }
      rpc_intelligence_conversations: {
        Args: { p_days?: number; p_org: string }
        Returns: Json
      }
      rpc_intelligence_insights: {
        Args: { p_days?: number; p_org: string }
        Returns: Json
      }
      rpc_kommo_upsert_contact: {
        Args: { p_data: Json; p_existing_id: string }
        Returns: string
      }
      rpc_kommo_upsert_opportunity: {
        Args: { p_data: Json; p_existing_id: string }
        Returns: string
      }
      rpc_list_agent_solved_threads: {
        Args: {
          p_assigned_user_id?: string
          p_limit?: number
          p_only_mine?: boolean
          p_organization_id: string
          p_since: string
        }
        Returns: Json[]
      }
      rpc_list_inbox_threads: {
        Args: {
          p_assigned_user_id: string
          p_include_service_endpoints: boolean
          p_limit?: number
          p_only_mine: boolean
          p_organization_id: string
          p_resolved_since: string
          p_tab: string
          p_unassigned_only?: boolean
        }
        Returns: Json[]
      }
      rpc_list_message_threads: {
        Args: {
          p_assigned_user_id?: string
          p_assigned_user_ids?: string[]
          p_channels?: string[]
          p_cursor_id?: string
          p_cursor_updated_at?: string
          p_endpoint_ids?: string[]
          p_limit?: number
          p_organization_id: string
          p_search?: string
          p_status?: string
          p_to_reply?: boolean
          p_unassigned_only?: boolean
        }
        Returns: {
          agent_typing: boolean
          assigned_user_id: string
          assigned_user_name: string
          awaiting_button_response: boolean
          channel: string
          contact_id: string
          contact_name: string
          contact_phone: string
          created_at: string
          id: string
          is_unread: boolean
          last_inbound_at: string
          last_message_at: string
          last_message_content: string
          last_message_direction: string
          last_message_id: string
          needs_human_attention: boolean
          status: string
          subject: string
          updated_at: string
          whatsapp_last_inbound_at: string
        }[]
      }
      rpc_list_message_threads_v2: {
        Args: {
          p_cursor_id?: string
          p_cursor_updated_at?: string
          p_filters?: Json
          p_limit?: number
          p_organization_id: string
        }
        Returns: {
          agent_typing: boolean
          ai_agent_name: string
          assigned_user_id: string
          assigned_user_name: string
          awaiting_button_response: boolean
          channel: string
          contact_id: string
          contact_name: string
          contact_phone: string
          created_at: string
          id: string
          is_unread: boolean
          last_inbound_at: string
          last_message_at: string
          last_message_content: string
          last_message_direction: string
          last_message_id: string
          needs_human_attention: boolean
          open_opportunity_id: string
          open_opportunity_tags: Json
          open_stage_id: string
          open_stage_name: string
          status: string
          subject: string
          updated_at: string
          whatsapp_last_inbound_at: string
        }[]
      }
      rpc_mark_thread_read: {
        Args: {
          p_device_token?: string
          p_source?: string
          p_thread_id: string
        }
        Returns: boolean
      }
      rpc_meta_assets_in_use_elsewhere: {
        Args: { p_connection: string; p_org: string }
        Returns: string[]
      }
      rpc_meta_effective_sync_assets: {
        Args: { p_org: string }
        Returns: {
          connection_id: string
          id: string
        }[]
      }
      rpc_org_has_text_ai: { Args: { p_org: string }; Returns: boolean }
      rpc_origin_report_v1: {
        Args: { p_from: string; p_org: string; p_to: string }
        Returns: Json
      }
      rpc_register_push_token: {
        Args: { p_expo_push_token: string; p_platform: string }
        Returns: string
      }
      rpc_register_push_token_v2: {
        Args: {
          p_app_version?: string
          p_expo_push_token: string
          p_platform: string
          p_supports_read_sync?: boolean
        }
        Returns: string
      }
      rpc_resolve_integration_job_manually: {
        Args: { p_job_id: string; p_note: string }
        Returns: undefined
      }
      rpc_retry_integration_job: {
        Args: { p_job_id: string }
        Returns: undefined
      }
      rpc_search_contacts: {
        Args: {
          p_created_from?: string
          p_created_to?: string
          p_lifecycle_stage?: string
          p_limit?: number
          p_offset?: number
          p_organization_id: string
          p_owner_user_id?: string
          p_search?: string
        }
        Returns: {
          company_name: string
          created_at: string
          email: string
          full_name: string
          id: string
          lifecycle_stage: string
          owner_user_id: string
          phone: string
          total_count: number
        }[]
      }
      rpc_select_meta_assets: {
        Args: { p_connection: string; p_org: string; p_selections: Json }
        Returns: number
      }
      rpc_set_contact_consent_v1: {
        Args: {
          p_channel: string
          p_contact_id: string
          p_granted: boolean
          p_purpose?: string
          p_source: string
          p_source_detail?: string
        }
        Returns: Json
      }
      rpc_set_operating_country: {
        Args: { p_country_code: string; p_organization_id: string }
        Returns: Json
      }
      rpc_site_pixel_v1: { Args: { p_org: string }; Returns: Json }
      rpc_transfer_user_portfolio_v1: {
        Args: {
          p_batch_size?: number
          p_from_user: string
          p_mode: string
          p_offset?: number
          p_organization_id: string
          p_targets?: string[]
        }
        Returns: Json
      }
      rpc_update_integration_job_payload: {
        Args: { p_job_id: string; p_payload: Json }
        Returns: undefined
      }
      rpc_user_portfolio_summary_v1: {
        Args: { p_organization_id: string; p_user_id: string }
        Returns: Json
      }
      sales_thread_status_rank: { Args: { p_status: string }; Returns: number }
      search_knowledge: {
        Args: {
          agent_id_filter?: string
          match_count?: number
          match_threshold?: number
          org_id: string
          query_embedding: string
        }
        Returns: {
          content: string
          content_type: string
          id: string
          metadata: Json
          similarity: number
          title: string
        }[]
      }
      search_knowledge_all: {
        Args: {
          match_count?: number
          match_threshold?: number
          org_id: string
          query_embedding: string
        }
        Returns: {
          category: string
          content: string
          id: string
          item_id: string
          resolved_content: string
          scope: string
          similarity: number
          title: string
        }[]
      }
      search_knowledge_chunks: {
        Args: {
          agent_id_filter?: string
          match_count?: number
          match_threshold?: number
          org_id: string
          query_embedding: string
        }
        Returns: {
          content: string
          content_type: string
          id: string
          item_id: string
          similarity: number
          title: string
        }[]
      }
      search_knowledge_global: {
        Args: {
          match_count?: number
          match_threshold?: number
          org_id: string
          p_categories?: string[]
          query_embedding: string
        }
        Returns: {
          category: string
          content: string
          id: string
          item_id: string
          resolved_content: string
          similarity: number
          title: string
        }[]
      }
      search_knowledge_product: {
        Args: {
          match_count?: number
          match_threshold?: number
          org_id: string
          p_categories?: string[]
          p_product_id: string
          query_embedding: string
        }
        Returns: {
          category: string
          content: string
          id: string
          item_id: string
          resolved_content: string
          similarity: number
          title: string
        }[]
      }
      service_analysis_candidates: {
        Args: { p_days: number; p_limit: number; p_org: string }
        Returns: {
          assigned_user_id: string
          contact_id: string
          last_inbound_at: string
          thread_id: string
        }[]
      }
      service_analysis_messages: {
        Args: { p_org: string; p_thread_ids: string[] }
        Returns: {
          content: string
          direction: string
          is_template: boolean
          media_type: string
          sender_agent_id: string
          sender_type: string
          sender_user_id: string
          sent_at: string
          thread_id: string
          transcript: string
        }[]
      }
      set_thread_reply_endpoint_pref: {
        Args: { _endpoint_id: string; _thread_id: string }
        Returns: string
      }
      site_pixel_link_visit: {
        Args: { p_code: string; p_contact: string; p_org: string }
        Returns: undefined
      }
      site_pixel_record_visit: {
        Args: {
          p_evidence: Json
          p_ip?: string
          p_key: string
          p_landing: string
          p_page_host: string
          p_referrer_host: string
          p_visitor: string
        }
        Returns: string
      }
      support_rating_claim_due: {
        Args: { _idle_minutes?: number; _limit?: number }
        Returns: {
          agent_id: string | null
          answer: string | null
          answered_at: string | null
          ask_message_id: string | null
          ask_status: string
          asked_at: string
          asked_on: string
          contact_id: string | null
          created_at: string
          id: string
          organization_id: string
          thread_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "support_agent_ratings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      support_rating_mark_asked: {
        Args: { _message_id?: string; _rating_id: string; _sent: boolean }
        Returns: undefined
      }
      support_rating_open: { Args: { _thread_id: string }; Returns: string }
      support_rating_record: {
        Args: { _answer: string; _rating_id: string }
        Returns: boolean
      }
      take_over_thread: {
        Args: { _reason?: string; _thread_id: string }
        Returns: Json
      }
      telephony_number_is_open: {
        Args: { _at?: string; _phone_number_id: string }
        Returns: boolean
      }
      telephony_transfer_enabled_for_org: {
        Args: { _org_id: string }
        Returns: boolean
      }
      telephony_v2_enabled_for_org: {
        Args: { _org_id: string }
        Returns: boolean
      }
      transition_opportunities_stage_batch_v1: {
        Args: {
          _close_date: string
          _opportunity_ids: string[]
          _organization_id: string
          _override: boolean
          _override_reason: string
          _source: string
          _target_stage_id: string
        }
        Returns: Json
      }
      transition_opportunity_stage_v1: {
        Args: {
          _close_date: string
          _opportunity_id: string
          _organization_id: string
          _override: boolean
          _override_reason: string
          _source: string
          _target_stage_id: string
        }
        Returns: Json
      }
      trigger_intelligence_backfill: {
        Args: { payload: Json }
        Returns: number
      }
      try_acquire_worker_lease: {
        Args: { p_holder: string; p_name: string; p_ttl_seconds?: number }
        Returns: boolean
      }
      try_lead_form_polling_lock: {
        Args: { p_lead_form_id: string }
        Returns: boolean
      }
      unmerge_message_thread: { Args: { p_loser: string }; Returns: undefined }
      update_organization_usage_metrics: {
        Args: { org_id: string }
        Returns: undefined
      }
      user_can_view_all: {
        Args: { _entity: string; _org_id: string }
        Returns: boolean
      }
      user_has_cs_permission: {
        Args: { _org: string; _perm: string }
        Returns: boolean
      }
      user_has_org_access: { Args: { org_id: string }; Returns: boolean }
      user_has_org_permission: {
        Args: { _org_id: string; _permission: string }
        Returns: boolean
      }
      user_has_telephony_permission: {
        Args: { _org_id: string; _permission: string }
        Returns: boolean
      }
    }
    Enums: {
      activity_type:
        | "note"
        | "message"
        | "call"
        | "task"
        | "status_change"
        | "pipeline_stage_change"
        | "system"
      app_role: "admin" | "sales_rep" | "viewer"
      call_type: "made" | "received" | "scheduled"
      cpf_verification_status:
        | "unverified"
        | "pending"
        | "verified"
        | "invalid"
        | "error"
        | "not_found"
      duplicate_check_mode: "none" | "email" | "phone" | "email_or_phone"
      lifecycle_stage: "lead" | "customer" | "inactive"
      onboarding_step:
        | "invites"
        | "first_contact"
        | "first_opportunity"
        | "completed"
      opportunity_status: "open" | "won" | "lost"
      pipeline_stage_type: "custom" | "won" | "lost"
      subscription_status: "active" | "trialing" | "past_due" | "canceled"
      task_priority: "low" | "medium" | "high"
      task_status: "open" | "completed" | "canceled"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      activity_type: [
        "note",
        "message",
        "call",
        "task",
        "status_change",
        "pipeline_stage_change",
        "system",
      ],
      app_role: ["admin", "sales_rep", "viewer"],
      call_type: ["made", "received", "scheduled"],
      cpf_verification_status: [
        "unverified",
        "pending",
        "verified",
        "invalid",
        "error",
        "not_found",
      ],
      duplicate_check_mode: ["none", "email", "phone", "email_or_phone"],
      lifecycle_stage: ["lead", "customer", "inactive"],
      onboarding_step: [
        "invites",
        "first_contact",
        "first_opportunity",
        "completed",
      ],
      opportunity_status: ["open", "won", "lost"],
      pipeline_stage_type: ["custom", "won", "lost"],
      subscription_status: ["active", "trialing", "past_due", "canceled"],
      task_priority: ["low", "medium", "high"],
      task_status: ["open", "completed", "canceled"],
    },
  },
} as const
