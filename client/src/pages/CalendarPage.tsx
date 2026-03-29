import React, { useEffect, useState, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Link } from 'react-router-dom';
import { calendarAPI, auditScheduleAPI, templateAPI, clinicAPI, userAPI } from '../services/api';
import { CalendarEvent } from '../types';

const CalendarPage: React.FC = () => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);

  // Form state for new audit schedule
  const [templates, setTemplates] = useState<any[]>([]);
  const [clinics, setClinics] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [auditForm, setAuditForm] = useState({
    template_id: '',
    clinic_id: '',
    recurrence_pattern: 'monthly',
    next_due_date: new Date().toISOString().split('T')[0],
    assigned_to: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Store audit schedules for modal display (schedule_id -> schedule data)
  const [schedulesMap, setSchedulesMap] = useState<Map<number, any>>(new Map());

  useEffect(() => {
    fetchEvents(new Date());
    fetchFormData();
  }, []);

  const fetchEvents = useCallback(async (date: Date) => {
    const startDate = new Date(date);
    startDate.setDate(startDate.getDate() - 30);
    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + 365); // Fetch 1 year ahead to capture recurring events

    try {
      // Also fetch audit schedules to show details in modal
      const [eventsRes, schedulesRes] = await Promise.all([
        calendarAPI.getEvents(startDate.toISOString(), endDate.toISOString()),
        auditScheduleAPI.getAll({ limit: 1000 })
      ]);

      setEvents(eventsRes.data.local_events);

      // Build a map of schedule_id -> schedule data
      const map = new Map<number, any>();
      schedulesRes.data.schedules.forEach((sch: any) => {
        map.set(sch.id, sch);
      });
      setSchedulesMap(map);
    } catch (error) {
      console.error('Failed to fetch calendar events:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchFormData = async () => {
    try {
      const [templatesRes, clinicsRes, usersRes] = await Promise.all([
        templateAPI.getAll(),
        clinicAPI.getAll(),
        userAPI.getAll()
      ]);
      setTemplates(templatesRes.data.templates);
      setClinics(clinicsRes.data.clinics);
      setUsers(usersRes.data.users);
    } catch (error) {
      console.error('Failed to fetch form data:', error);
    }
  };

  const handleEventClick = (clickInfo: any) => {
    const event = events.find(e => e.id === clickInfo.event.id);
    if (event) {
      setSelectedEvent(event);
      setShowEventModal(true);
    }
  };

  const isScheduleEvent = (event: any) => {
    return event.extendedProps?.is_schedule || event.is_schedule || event.id.toString().startsWith('schedule-');
  };

  const isActionEvent = (event: any) => {
    return event.extendedProps?.is_action || event.is_action || event.id.toString().startsWith('action-');
  };

  const eventColorMap: Record<string, string> = {
    audit: '#3b82f6',
    action_due: '#ef4444',
    training: '#10b981',
    general: '#6b7280'
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case 'audit': return 'Audit Event';
      case 'action_due': return 'Action Due';
      case 'training': return 'Training';
      case 'general': return 'General Event';
      default: return type;
    }
  };

  const fullCalendarEvents = events.map(event => {
    const isSchedule = isScheduleEvent(event);
    const isAction = isActionEvent(event);
    return {
      id: event.id.toString(),
      title: event.title,
      start: event.start_datetime,
      ...(event.end_datetime && { end: event.end_datetime }),
      color: isSchedule ? '#f59e0b' : (isAction ? '#dc2626' : (eventColorMap[event.event_type] || '#3b82f6')),
      extendedProps: {
        event_type: event.event_type,
        is_schedule: isSchedule,
        is_action: isAction,
        schedule_id: event.schedule_id,
        action_id: event.action_id,
        audit_id: event.audit_id
      }
    };
  });

  const handleAuditFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAuditForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setSubmitting(true);

    try {
      const response = await auditScheduleAPI.create({
        template_id: Number(auditForm.template_id),
        clinic_id: Number(auditForm.clinic_id),
        recurrence_pattern: auditForm.recurrence_pattern as any,
        next_due_date: auditForm.next_due_date,
        assigned_to: auditForm.assigned_to ? Number(auditForm.assigned_to) : undefined
      });

      setFormSuccess('Audit schedule created successfully!');
      setAuditForm({
        template_id: '',
        clinic_id: '',
        recurrence_pattern: 'monthly',
        next_due_date: new Date().toISOString().split('T')[0],
        assigned_to: ''
      });

      // Refresh calendar events
      fetchEvents(new Date());
      // Close modal after a short delay
      setTimeout(() => {
        setShowAuditModal(false);
        setFormSuccess('');
      }, 1000);
    } catch (error: any) {
      console.error('Failed to create audit schedule:', error);
      setFormError(error.response?.data?.error || 'Failed to create audit schedule');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading calendar...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
          <p className="text-gray-600">
            Internal compliance calendar - audits and action deadlines
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowAuditModal(true)}
            className="btn-primary"
          >
            + New Audit
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="card bg-gray-50">
        <div className="card-body">
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-500"></div>
              <span>Audit Event</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-amber-500"></div>
              <span>Scheduled Audit (Recurring)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500"></div>
              <span>Action Due Date</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
          }}
          events={fullCalendarEvents}
          eventClick={handleEventClick}
          selectable={true}
          selectMirror={true}
          dayMaxEvents={true}
          height="auto"
          editable={false}
          eventDrop={false}
        />
      </div>

      {/* Event Detail Modal */}
      {showEventModal && selectedEvent && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">{selectedEvent.title}</h3>
                <button
                  onClick={() => setShowEventModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-500">Type</span>
                  <p className="text-sm text-gray-900">
                    {isScheduleEvent(selectedEvent) ? 'Scheduled Audit (Recurring)' :
                     isActionEvent(selectedEvent) ? 'Action Due Date' :
                     getEventTypeLabel(selectedEvent.event_type)}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-500">Date</span>
                  <p className="text-sm text-gray-900">
                    {new Date(selectedEvent.start_datetime).toLocaleDateString('en-GB', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>

                {/* Show recurrence details for schedule events */}
                {isScheduleEvent(selectedEvent) && (() => {
                  const scheduleId = selectedEvent.extendedProps?.schedule_id;
                  const schedule = scheduleId ? schedulesMap.get(scheduleId) : null;
                  if (schedule) {
                    return (
                      <>
                        <div>
                          <span className="text-sm font-medium text-gray-500">Recurrence</span>
                          <p className="text-sm text-gray-900 capitalize">
                            {schedule.recurrence_pattern.replace('_', ' ')}
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500">Next Due Date</span>
                          <p className="text-sm text-gray-900">
                            {new Date(schedule.next_due_date).toLocaleDateString('en-GB')}
                          </p>
                        </div>
                        {schedule.last_completed_date && (
                          <div>
                            <span className="text-sm font-medium text-gray-500">Last Completed</span>
                            <p className="text-sm text-gray-900">
                              {new Date(schedule.last_completed_date).toLocaleDateString('en-GB')}
                            </p>
                          </div>
                        )}
                      </>
                    );
                  }
                  return null;
                })()}

                {selectedEvent.description && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Description</span>
                    <p className="text-sm text-gray-900 whitespace-pre-line">{selectedEvent.description}</p>
                  </div>
                )}
                {isActionEvent(selectedEvent) && selectedEvent.action_id && (
                  <div className="pt-2">
                    <Link
                      to={`/actions/${selectedEvent.action_id}`}
                      onClick={() => setShowEventModal(false)}
                      className="btn-primary text-sm w-full text-center"
                    >
                      View Action
                    </Link>
                  </div>
                )}
                {isScheduleEvent(selectedEvent) && (
                  <div className="pt-2">
                    <Link
                      to={`/audit-schedules`}
                      onClick={() => setShowEventModal(false)}
                      className="btn-secondary text-sm w-full text-center"
                    >
                      Manage Schedule
                    </Link>
                  </div>
                )}
              </div>

              <div className="border-t pt-4">
                <button
                  onClick={() => setShowEventModal(false)}
                  className="btn-secondary w-full"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Audit Schedule Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">Schedule New Audit</h3>
                <button
                  onClick={() => setShowAuditModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {formError && (
                <div className="rounded-md bg-red-50 p-3">
                  <p className="text-sm text-red-800">{formError}</p>
                </div>
              )}

              {formSuccess && (
                <div className="rounded-md bg-green-50 p-3">
                  <p className="text-sm text-green-800">{formSuccess}</p>
                </div>
              )}

              <form onSubmit={handleCreateAudit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Audit Template *
                  </label>
                  <select
                    name="template_id"
                    value={auditForm.template_id}
                    onChange={handleAuditFormChange}
                    className="input-field"
                    required
                  >
                    <option value="">Select template</option>
                    {templates.map(template => (
                      <option key={template.id} value={template.id}>{template.name} ({template.category})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Clinic *
                  </label>
                  <select
                    name="clinic_id"
                    value={auditForm.clinic_id}
                    onChange={handleAuditFormChange}
                    className="input-field"
                    required
                  >
                    <option value="">Select clinic</option>
                    {clinics.map(clinic => (
                      <option key={clinic.id} value={clinic.id}>{clinic.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Recurrence Pattern *
                  </label>
                  <select
                    name="recurrence_pattern"
                    value={auditForm.recurrence_pattern}
                    onChange={handleAuditFormChange}
                    className="input-field"
                    required
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="six_monthly">Six Monthly</option>
                    <option value="annually">Annually</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Due Date *
                  </label>
                  <input
                    type="date"
                    name="next_due_date"
                    value={auditForm.next_due_date}
                    onChange={handleAuditFormChange}
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assigned To (Optional)
                  </label>
                  <select
                    name="assigned_to"
                    value={auditForm.assigned_to}
                    onChange={handleAuditFormChange}
                    className="input-field"
                  >
                    <option value="">Unassigned</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAuditModal(false)}
                    className="btn-secondary"
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Creating...' : 'Create Schedule'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
