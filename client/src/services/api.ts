import axios from 'axios';
import type {
  AuthResponse,
  Clinic,
  AuditTemplate,
  Audit,
  Action,
  CalendarEvent,
  Report,
  AuditSchedule,
  Policy
} from '../types';

// Use Vite's env variables
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log('[API Interceptor] Request:', {
      method: config.method?.toUpperCase(),
      url: config.url,
      hasToken: !!token
    });
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle response errors
api.interceptors.response.use(
  (response) => {
    console.log('[API Interceptor] Response:', {
      method: response.config.method?.toUpperCase(),
      url: response.config.url,
      status: response.status
    });
    return response;
  },
  (error) => {
    console.error('[API Interceptor] Error response:', {
      method: error.config?.method?.toUpperCase(),
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data
    });
    if (error.response?.status === 401 || error.response?.status === 403) {
      console.log('[API Interceptor] Auth error (401/403), clearing storage and redirecting to login');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),
  register: (email: string, password: string, name: string, role?: string) =>
    api.post<AuthResponse>('/auth/register', { email, password, name, role }),
  getProfile: () =>
    api.get<{ user: any }>('/auth/profile'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/change-password', { currentPassword, newPassword })
};

// User APIs
export const userAPI = {
  getAll: (params?: { page?: number; limit?: number; role?: string }) =>
    api.get<{ users: any[]; pagination: any }>('/users', { params }),
  getById: (id: number) =>
    api.get<{ user: any }>(`/users/${id}`),
  update: (id: number, data: { name?: string; role?: string }) =>
    api.put<{ user: any }>(`/users/${id}`, data),
  delete: (id: number) =>
    api.delete(`/users/${id}`)
};


// Clinic APIs
export const clinicAPI = {
  getAll: (params?: { page?: number; limit?: number; active?: boolean }) =>
    api.get<{ clinics: Clinic[]; pagination: any }>('/clinics', { params }),
  getById: (id: number) =>
    api.get<{ clinic: Clinic }>(`/clinics/${id}`),
  create: (data: Omit<Clinic, 'id' | 'created_at' | 'updated_at'>) =>
    api.post<{ clinic: Clinic }>('/clinics', data),
  update: (id: number, data: Partial<Clinic>) =>
    api.put<{ clinic: Clinic }>(`/clinics/${id}`, data),
  delete: (id: number) =>
    api.delete(`/clinics/${id}`)
};

// Template APIs
export const templateAPI = {
  getAll: (params?: { category?: string; active?: boolean }) =>
    api.get<{ templates: AuditTemplate[] }>('/templates', { params }),
  getById: (id: number) =>
    api.get<{ template: AuditTemplate }>(`/templates/${id}`),
  create: (data: Omit<AuditTemplate, 'id' | 'created_by' | 'created_at' | 'updated_at' | 'is_active'>) =>
    api.post<{ template: AuditTemplate }>('/templates', data),
  update: (id: number, data: Partial<AuditTemplate>) =>
    api.put<{ template: AuditTemplate }>(`/templates/${id}`, data),
  delete: (id: number) =>
    api.delete(`/templates/${id}`)
};

// Audit APIs
export const auditAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    clinic_id?: number;
    auditor_id?: number;
    start_date?: string;
    end_date?: string;
  }) =>
    api.get<{ audits: Audit[]; pagination: any }>('/audits', { params }),
  getById: (id: number) =>
    api.get<{ audit: Audit }>(`/audits/${id}`),
  create: (data: {
    template_id?: number;
    clinic_id: number;
    audit_date: string;
    auditor_id?: number;
    notes?: string;
    schedule_id?: number;
  }) =>
    api.post<{ audit: Audit }>('/audits', data),
  update: (id: number, data: {
    audit_date?: string;
    notes?: string;
    status?: string;
  }) =>
    api.put<{ audit: Audit }>(`/audits/${id}`, data),
  delete: (id: number) =>
    api.delete(`/audits/${id}`),
  complete: (id: number) =>
    api.post<{ message: string; audit: Audit; overall_score: number; actions_created: number }>(`/audits/${id}/complete`),
  submitResponses: (id: number, responses: any[]) =>
    api.post(`/audits/${id}/responses`, { responses })
};

// Action APIs
export const actionAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    priority?: string;
    assigned_to?: number;
    audit_id?: number;
    overdue?: boolean;
  }) =>
    api.get<{ actions: Action[]; stats: any; pagination: any }>('/actions', { params }),
  getById: (id: number) =>
    api.get<{ action: Action }>(`/actions/${id}`),
  create: (data: {
    title: string;
    description: string;
    audit_id?: number;
    priority?: string;
    assigned_to?: number;
    due_date?: string;
  }) =>
    api.post<{ action: Action }>('/actions', data),
  update: (id: number, data: Partial<Action>) =>
    api.put<{ action: Action }>(`/actions/${id}`, data),
  delete: (id: number) =>
    api.delete(`/actions/${id}`)
};

// Calendar APIs
export const calendarAPI = {
  getEvents: (start_date: string, end_date: string) =>
    api.get<{ local_events: CalendarEvent[]; google_events: any[]; sync_enabled: boolean }>('/calendar/events', {
      params: { start_date, end_date }
    }),
  createEvent: (data: {
    title: string;
    description?: string;
    event_type: 'audit' | 'action_due' | 'training' | 'general';
    start_datetime: string;
    end_datetime?: string;
    audit_id?: number;
    action_id?: number;
    location?: string;
  }) =>
    api.post<{ event: CalendarEvent; synced_to_google: boolean }>('/calendar/events', data),
  updateEvent: (id: number, data: {
    title?: string;
    description?: string;
    event_type?: string;
    start_datetime?: string;
    end_datetime?: string;
    location?: string;
  }) =>
    api.put<{ event: CalendarEvent }>(`/calendar/events/${id}`, data),
  deleteEvent: (id: number) =>
    api.delete(`/calendar/events/${id}`),
  getSyncStatus: () =>
    api.get<{ enabled: boolean; user_id: number }>('/calendar/sync/status')
};

// Audit Schedule APIs
export const auditScheduleAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    clinic_id?: number;
    template_id?: number;
    assigned_to?: number;
  }) =>
    api.get<{ schedules: AuditSchedule[]; pagination: any }>('/audit-schedules', { params }),
  getById: (id: number) =>
    api.get<{ schedule: AuditSchedule }>(`/audit-schedules/${id}`),
  create: (data: {
    template_id: number;
    clinic_id: number;
    recurrence_pattern: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'six_monthly' | 'annually';
    next_due_date: string;
    assigned_to?: number;
  }) =>
    api.post<{ schedule: AuditSchedule }>('/audit-schedules', data),
  update: (id: number, data: Partial<AuditSchedule>) =>
    api.put<{ schedule: AuditSchedule }>(`/audit-schedules/${id}`, data),
  delete: (id: number) =>
    api.delete(`/audit-schedules/${id}`),
  advance: (id: number) =>
    api.post<{ schedule: AuditSchedule; next_due_date: string }>(`/audit-schedules/${id}/advance`)
};

// Report APIs
export const reportAPI = {
  generateAuditReport: (auditId: number) =>
    api.post<{ report: Report }>(`/reports/audit/${auditId}`),
  generateCsv: (type: 'audits' | 'actions') =>
    api.post<{ report: Report }>(`/reports/csv/${type}`),
  getAll: (params?: { page?: number; limit?: number; audit_id?: number }) =>
    api.get<{ reports: Report[]; pagination: any }>('/reports', { params }),
  delete: (id: number) =>
    api.delete(`/reports/${id}`)
};

// Policy APIs
export const policyAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    category?: string;
    status?: string;
    search?: string;
    created_by?: number;
  }) =>
    api.get<{ policies: Policy[]; pagination: any }>('/policies', { params }),
  getById: (id: number) =>
    api.get<{ policy: Policy }>(`/policies/${id}`),
  create: (data: {
    title: string;
    content: string;
    category: string;
    status?: string;
    file_path?: string;
  }) =>
    api.post<{ policy: Policy }>('/policies', data),
  update: (id: number, data: Partial<Policy>) =>
    api.put<{ policy: Policy }>(`/policies/${id}`, data),
  delete: (id: number) =>
    api.delete(`/policies/${id}`),
  uploadFile: (id: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('policy_id', id.toString());
    return api.post<{ message: string; file: { file_path: string } }>(`/policies/${id}/upload`, formData);
  },
  download: (id: number) =>
    api.get(`/policies/${id}/download`, { responseType: 'blob' })
};

// Upload APIs
export const uploadAPI = {
  uploadFile: (formData: FormData) =>
    api.post<{ message: string; files: any[] }>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  downloadFile: (id: number) =>
    api.get(`/upload/${id}`, { responseType: 'blob' })
};

export default api;
