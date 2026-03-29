import { Request, Response } from 'express';
import { Database } from '../database/db.js';

export const getEvents = async (req: Request, res: Response) => {
  try {
    const { start_date, end_date } = req.query;

    let events = await Database.findAll('calendar_events');
    let schedules = await Database.findAll('audit_schedules');
    let actions = await Database.findAll('actions');

    // Filter by date range
    if (start_date || end_date) {
      actions = actions.filter(a => {
        if (!a.due_date) return false;
        if (start_date && a.due_date < String(start_date)) return false;
        if (end_date && a.due_date > String(end_date)) return false;
        return true;
      });
    }

    // Get related data for enrichment
    const templates = await Database.findAll('audit_templates');
    const clinics = await Database.findAll('clinics');
    const users = await Database.findAll('users');
    const audits = await Database.findAll('audits');

    // Helper: Compute recurrence occurrences for a schedule within date range
    const computeRecurrences = (schedule: any): string[] => {
      const occurrences: string[] = [];

      // Parse next_due_date as local date (YYYY-MM-DD)
      const [y, m, d] = schedule.next_due_date.split('-').map(Number);
      const start = new Date(y, m - 1, d); // local date

      const rangeStart = start_date ? new Date(String(start_date)) : new Date(0);
      const rangeEnd = end_date ? new Date(String(end_date)) : new Date();
      // Cap at 2 years from first due date to prevent infinite
      const maxDate = new Date(start);
      maxDate.setFullYear(maxDate.getFullYear() + 2);

      const formatDate = (date: Date): string => {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      };

      const addOccurrence = (date: Date) => {
        if (date < rangeStart) return;
        if (date > rangeEnd || date > maxDate) return;
        const dateStr = formatDate(date);
        if (!occurrences.includes(dateStr)) {
          occurrences.push(dateStr);
        }
      };

      // Add first occurrence
      addOccurrence(start);

      // Helper to add months while preserving day-of-month (clamp to end of month)
      const addMonths = (date: Date, months: number): Date => {
        const result = new Date(date);
        const day = date.getDate();
        // Set to 1st to avoid overflow, then set month, then clamp day
        result.setDate(1);
        result.setMonth(result.getMonth() + months);
        const daysInMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
        result.setDate(Math.min(day, daysInMonth));
        return result;
      };

      // Generate additional occurrences based on pattern
      let i = 1;
      const safetyLimit = 1000;

      while (i < safetyLimit) {
        let occ: Date | null = null;
        const pattern = schedule.recurrence_pattern;

        if (pattern === 'daily') {
          occ = new Date(start);
          occ.setDate(start.getDate() + i);
        } else if (pattern === 'weekly') {
          occ = new Date(start);
          occ.setDate(start.getDate() + i * 7);
        } else if (pattern === 'monthly') {
          occ = addMonths(start, i);
        } else if (pattern === 'quarterly') {
          occ = addMonths(start, i * 3);
        } else if (pattern === 'six_monthly') {
          occ = addMonths(start, i * 6);
        } else if (pattern === 'annually') {
          occ = addMonths(start, i * 12);
        } else {
          break;
        }

        if (!occ) break;

        // Stop if beyond both rangeEnd and maxDate
        if (occ > rangeEnd && occ > maxDate) break;
        // Skip if before rangeStart but continue
        if (occ < rangeStart) {
          i++;
          continue;
        }

        addOccurrence(occ);
        i++;
      }

      return occurrences;
    };

    // Generate schedule events from recurrence
    const scheduleEvents: any[] = [];
    for (const schedule of schedules) {
      // Only include active schedules
      if (schedule.status !== 'active') continue;

      const template = templates.find(t => t.id === schedule.template_id);
      const clinic = clinics.find(c => c.id === schedule.clinic_id);
      const assignedUser = users.find(u => u.id === schedule.assigned_to);

      const occurrenceDates = computeRecurrences(schedule);
      for (let i = 0; i < occurrenceDates.length; i++) {
        const dateStr = occurrenceDates[i];
        scheduleEvents.push({
          id: `schedule-${schedule.id}-${i}`,
          title: `Audit: ${template?.name || 'Audit'}`,
          description: `Recurrence: ${schedule.recurrence_pattern}\nClinic: ${clinic?.name || 'N/A'}\nAssigned to: ${assignedUser?.name || 'Unassigned'}`,
          event_type: 'audit',
          start_datetime: `${dateStr}T09:00:00`,
          end_datetime: `${dateStr}T17:00:00`,
          location: clinic?.name || '',
          sync_status: 'pending',
          audit_id: null,
          action_id: null,
          is_schedule: true,
          schedule_id: schedule.id
        });
      }
    }

    // Enrich action due date events (filtered by date range already)
    const actionEvents = actions.map(a => {
      if (!a.due_date) return null;
      const audit = a.audit_id ? audits.find(au => au.id === a.audit_id) : null;
      const template = audit ? templates.find(t => t.id === audit.template_id) : null;
      const clinic = audit ? clinics.find(c => c.id === audit.clinic_id) : null;

      const actionTitle = a.title.length > 50 ? a.title.substring(0, 50) + '...' : a.title;
      const description = `Priority: ${a.priority.toUpperCase()}\nStatus: ${a.status}\nDue: ${a.due_date}\n\n${a.description}\n\n${a.audit_id ? `Linked to audit: ${template?.name || '#'+a.audit_id}` : 'No linked audit'}`;

      return {
        id: `action-${a.id}`,
        title: `Action Due: ${actionTitle}`,
        description,
        event_type: 'action_due',
        start_datetime: `${a.due_date}T09:00:00.000Z`,
        end_datetime: `${a.due_date}T17:00:00.000Z`,
        location: clinic?.name || '',
        sync_status: 'pending',
        audit_id: a.audit_id,
        action_id: a.id,
        is_action: true
      };
    }).filter(Boolean);

    // Merge all events
    const allEvents = [...events, ...scheduleEvents, ...actionEvents];

    // Filter by date range if provided (using Date comparisons)
    let result = allEvents;
    if (start_date || end_date) {
      const startDateObj = start_date ? new Date(String(start_date)) : null;
      const endDateObj = end_date ? new Date(String(end_date)) : null;
      result = allEvents.filter(e => {
        const eventDate = new Date(e.start_datetime);
        if (startDateObj && eventDate < startDateObj) return false;
        if (endDateObj && eventDate > endDateObj) return false;
        return true;
      });
    }

    res.json({ local_events: result, google_events: [], sync_enabled: false });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createEvent = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { title, description, event_type, start_datetime, end_datetime, location, audit_id, action_id } = req.body;

    const eventId = await Database.insert('calendar_events', {
      audit_id: audit_id || null,
      action_id: action_id || null,
      title,
      description: description || '',
      event_type,
      start_datetime: start_datetime,
      end_datetime: end_datetime || null,
      location: location || null,
      attendees: '[]',
      sync_status: 'pending',
      created_at: new Date().toISOString()
    });

    const event = await Database.findById('calendar_events', eventId);
    res.status(201).json({ event, synced_to_google: false });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateEvent = async (req: Request, res: Response) => {
  try {
    const eventId = Number(req.params.id);
    const { title, description, event_type, start_datetime, end_datetime, location } = req.body;

    const updates: any = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (event_type !== undefined) updates.event_type = event_type;
    if (start_datetime !== undefined) updates.start_datetime = start_datetime;
    if (end_datetime !== undefined) updates.end_datetime = end_datetime;
    if (location !== undefined) updates.location = location;

    await Database.updateById('calendar_events', eventId, updates);
    const event = await Database.findById('calendar_events', eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json({ event });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteEvent = async (req: Request, res: Response) => {
  try {
    const eventId = Number(req.params.id);
    await Database.deleteById('calendar_events', eventId);
    res.json({ message: 'Event deleted' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSyncStatus = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    // For simplicity, check if user has google tokens
    const users = await Database.findAll('users', { id: userId });
    const user = users[0];
    const enabled = !!user?.google_calendar_id;
    res.json({ enabled, user_id: userId });
  } catch (error) {
    console.error('Get sync status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
