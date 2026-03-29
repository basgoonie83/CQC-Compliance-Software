-- CQC Compliance Management Database Schema
-- SQLite with better-sqlite3

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK(role IN ('admin', 'manager', 'clinician', 'auditor')) NOT NULL DEFAULT 'clinician',
  google_calendar_id TEXT,
  google_refresh_token TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Clinics table
CREATE TABLE IF NOT EXISTS clinics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  cqc_registration_number TEXT,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Audit Templates table
CREATE TABLE IF NOT EXISTS audit_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  questions TEXT NOT NULL, -- JSON string
  created_by INTEGER REFERENCES users(id),
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Audits table
CREATE TABLE IF NOT EXISTS audits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER REFERENCES audit_templates(id),
  clinic_id INTEGER REFERENCES clinics(id),
  audit_date DATE NOT NULL,
  auditor_id INTEGER REFERENCES users(id),
  status TEXT CHECK(status IN ('planned', 'in_progress', 'completed', 'cancelled')) DEFAULT 'planned',
  overall_score DECIMAL(5,2),
  notes TEXT,
  evidence_links TEXT, -- JSON array string
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES audit_templates(id),
  FOREIGN KEY (clinic_id) REFERENCES clinics(id),
  FOREIGN KEY (auditor_id) REFERENCES users(id)
);

-- Audit Responses table
CREATE TABLE IF NOT EXISTS audit_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audit_id INTEGER REFERENCES audits(id),
  question_id TEXT NOT NULL,
  response TEXT,
  option_selected INTEGER,
  notes TEXT,
  evidence_file_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(audit_id, question_id),
  FOREIGN KEY (audit_id) REFERENCES audits(id) ON DELETE CASCADE
);

-- Actions table
CREATE TABLE IF NOT EXISTS actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audit_id INTEGER REFERENCES audits(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT CHECK(priority IN ('critical', 'high', 'medium', 'low')) DEFAULT 'medium',
  status TEXT CHECK(status IN ('open', 'in_progress', 'completed', 'overdue')) DEFAULT 'open',
  assigned_to INTEGER REFERENCES users(id),
  due_date DATE,
  completion_date DATE,
  created_by INTEGER REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (audit_id) REFERENCES audits(id),
  FOREIGN KEY (assigned_to) REFERENCES users(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Calendar Events table
CREATE TABLE IF NOT EXISTS calendar_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_event_id TEXT UNIQUE,
  audit_id INTEGER REFERENCES audits(id),
  action_id INTEGER REFERENCES actions(id),
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT CHECK(event_type IN ('audit', 'action_due', 'training', 'general')) NOT NULL,
  start_datetime DATETIME NOT NULL,
  end_datetime DATETIME,
  location TEXT,
  attendees TEXT, -- JSON array string
  sync_status TEXT CHECK(sync_status IN ('pending', 'synced', 'error')) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (audit_id) REFERENCES audits(id),
  FOREIGN KEY (action_id) REFERENCES actions(id)
);

-- Attachments table
CREATE TABLE IF NOT EXISTS attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audit_id INTEGER REFERENCES audits(id),
  action_id INTEGER REFERENCES actions(id),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT,
  file_size INTEGER,
  uploaded_by INTEGER REFERENCES users(id),
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (audit_id) REFERENCES audits(id),
  FOREIGN KEY (action_id) REFERENCES actions(id),
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audit_id INTEGER REFERENCES audits(id),
  report_type TEXT NOT NULL,
  generated_by INTEGER REFERENCES users(id),
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (audit_id) REFERENCES audits(id),
  FOREIGN KEY (generated_by) REFERENCES users(id)
);

-- Policies table
CREATE TABLE IF NOT EXISTS policies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  content TEXT NOT NULL, -- Markdown or HTML content
  file_path TEXT, -- Path to stored PDF if uploaded
  version TEXT DEFAULT '1.0',
  status TEXT CHECK(status IN ('draft', 'active', 'archived')) DEFAULT 'draft',
  created_by INTEGER REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_audits_audit_date ON audits(audit_date);
CREATE INDEX IF NOT EXISTS idx_audits_status ON audits(status);
CREATE INDEX IF NOT EXISTS idx_audits_clinic_id ON audits(clinic_id);
CREATE INDEX IF NOT EXISTS idx_audits_auditor_id ON audits(auditor_id);
CREATE INDEX IF NOT EXISTS idx_actions_status ON actions(status);
CREATE INDEX IF NOT EXISTS idx_actions_assigned_to ON actions(assigned_to);
CREATE INDEX IF NOT EXISTS idx_actions_due_date ON actions(due_date);
CREATE INDEX IF NOT EXISTS idx_calendar_events_start ON calendar_events(start_datetime);
CREATE INDEX IF NOT EXISTS idx_calendar_events_sync ON calendar_events(sync_status);

-- Insert default admin user (password: admin123 - change in production!)
-- Password hash for 'admin123' using bcrypt with 10 rounds
INSERT OR IGNORE INTO users (email, password_hash, name, role)
VALUES ('admin@clinic.com', '$2b$10$rODHcvvUSq1xMb9YvERH.OVv9o3Y9CPnzq5wz3Y3NZBmN3aYR7K4m', 'System Administrator', 'admin');

-- Insert default clinic
INSERT OR IGNORE INTO clinics (name, address, phone, cqc_registration_number)
VALUES ('Mobile IV Drip Clinic', '123 Healthcare Lane, London, UK', '+44 20 7123 4567', 'CQC-REG-001');
