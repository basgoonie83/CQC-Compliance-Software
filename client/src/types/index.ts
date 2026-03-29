export interface User {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'clinician' | 'auditor';
  created_at: string;
}

export interface Clinic {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  cqc_registration_number: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditTemplateQuestion {
  id: string;
  text: string;
  type: 'multiple_choice' | 'text' | 'number' | 'date' | 'boolean';
  required: boolean;
  options?: Array<{
    text: string;
    score?: number;
  }>;
  section?: string; // Optional section header for grouping questions
}

export interface AuditTemplate {
  id: number;
  name: string;
  category: string;
  description: string | null;
  questions: AuditTemplateQuestion[];
  created_by: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Audit {
  id: number;
  template_id: number | null;
  clinic_id: number;
  audit_date: string;
  auditor_id: number;
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  overall_score: number | null;
  notes: string | null;
  evidence_links: string | null;
  schedule_id: number | null;
  created_at: string;
  updated_at: string;
  template_name?: string;
  template_category?: string;
  clinic_name?: string;
  auditor_name?: string;
  template_questions?: AuditTemplateQuestion[];
  responses?: AuditResponse[];
  attachments?: Attachment[];
  actions?: Action[];
}

export interface AuditResponse {
  id: number;
  audit_id: number;
  question_id: string;
  response: string | null;
  option_selected: number | null;
  notes: string | null;
  evidence_file_path: string | null;
  created_at: string;
}

export interface Action {
  id: number;
  audit_id: number | null;
  title: string;
  description: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'completed' | 'overdue';
  assigned_to: number | null;
  due_date: string | null;
  completion_date: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
  source_question_id?: string | null;
  source_section?: string | null;
  assigned_to_name?: string;
  clinic_name?: string;
  audit_title?: string;
  audit_date?: string;
  template_name?: string;
}

export interface CalendarEvent {
  id: number | string;
  google_event_id: string | null;
  audit_id: number | null;
  action_id: number | null;
  title: string;
  description: string | null;
  event_type: 'audit' | 'action_due' | 'training' | 'general';
  start_datetime: string;
  end_datetime: string | null;
  location: string | null;
  attendees: string | null;
  sync_status: 'pending' | 'synced' | 'error';
  created_at: string;
  is_schedule?: boolean;
  schedule_id?: number;
}

export interface AuditSchedule {
  id: number;
  template_id: number;
  clinic_id: number;
  assigned_to: number | null;
  recurrence_pattern: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'six_monthly' | 'annually';
  next_due_date: string;
  last_completed_date: string | null;
  status: 'active' | 'paused';
  created_by: number;
  created_at: string;
  updated_at: string;
  template_name?: string;
  template_category?: string;
  clinic_name?: string;
  assigned_to_name?: string;
  created_by_name?: string;
}

export interface Attachment {
  id: number;
  audit_id: number | null;
  action_id: number | null;
  file_name: string;
  file_path: string;
  file_type: string | null;
  file_size: number | null;
  uploaded_by: number;
  uploaded_at: string;
}

export interface Report {
  id: number;
  audit_id: number | null;
  report_type: string;
  generated_by: number;
  file_path: string;
  file_name: string;
  generated_at: string;
  download_url: string;
}

export interface Policy {
  id: number;
  title: string;
  category: string;
  content: string;
  file_path: string | null;
  version: string;
  status: 'draft' | 'active' | 'archived';
  created_by: number;
  created_at: string;
  updated_at: string;
  created_by_name?: string;
  file_exists?: boolean;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  [key: string]: any;
}
