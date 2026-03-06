import { createClient } from "@supabase/supabase-js";

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnon);

// ── Types ────────────────────────────────────────────────────────────────────

export interface Company {
  id: string;
  name: string;
  domain: string | null;
  linkedin_url: string | null;
  location: string | null;
  employee_count: number | null;
  funding_stage: string | null;
  funding_amount_usd: number | null;
  crunchbase_url: string | null;
  has_recruiter: boolean;
  icp_match: boolean;
  source: string | null;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  title: string | null;
  url: string | null;
  board: string | null;
  posted_date: string | null;
  days_open: number | null;
  priority: string | null;
  status: string;
  first_seen_at: string;
  companies?: { name: string; domain: string | null };
}

export interface Contact {
  id: string;
  company_id: string;
  full_name: string | null;
  title: string | null;
  email: string | null;
  linkedin_url: string | null;
  email_verified: boolean;
  enrichment_source: string | null;
  created_at: string;
  companies?: { name: string };
}

export interface OutreachLog {
  id: string;
  contact_id: string;
  job_id: string;
  sequence_name: string | null;
  status: string;
  sent_at: string | null;
  last_activity_at: string | null;
  notes: string | null;
}
