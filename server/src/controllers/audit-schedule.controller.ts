import { Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { Database } from '../database/db.js';

export const getAuditSchedules = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, status, clinic_id, template_id, assigned_to } = req.query;
    let schedules = await Database.findAll('audit_schedules');

    if (status) schedules = schedules.filter(s => s.status === status);
    if (clinic_id) schedules = schedules.filter(s => s.clinic_id === Number(clinic_id));
    if (template_id) schedules = schedules.filter(s => s.template_id === Number(template_id));
    if (assigned_to) schedules = schedules.filter(s => s.assigned_to === Number(assigned_to));

    // Enrich with related data
    const templates = await Database.findAll('audit_templates');
    const clinics = await Database.findAll('clinics');
    const users = await Database.findAll('users');

    schedules.sort((a, b) => new Date(a.next_due_date).getTime() - new Date(b.next_due_date).getTime());

    const offset = (Number(page) - 1) * Number(limit);
    const paginated = schedules.slice(offset, offset + Number(limit));

    const enriched = paginated.map(schedule => ({
      ...schedule,
      template_name: templates.find(t => t.id === schedule.template_id)?.name,
      template_category: templates.find(t => t.id === schedule.template_id)?.category,
      clinic_name: clinics.find(c => c.id === schedule.clinic_id)?.name,
      assigned_to_name: users.find(u => u.id === schedule.assigned_to)?.name,
      created_by_name: users.find(u => u.id === schedule.created_by)?.name
    }));

    res.json({
      schedules: enriched,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: schedules.length,
        pages: Math.ceil(schedules.length / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get audit schedules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAuditSchedule = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const schedules = await Database.findAll('audit_schedules', { id: Number(req.params.id) });
      if (schedules.length === 0) {
        return res.status(404).json({ error: 'Audit schedule not found' });
      }
      const schedule = schedules[0];

      // Enrich with related data
      const templates = await Database.findAll('audit_templates');
      const clinics = await Database.findAll('clinics');
      const users = await Database.findAll('users');

      res.json({
        schedule: {
          ...schedule,
          template_name: templates.find(t => t.id === schedule.template_id)?.name,
          template_category: templates.find(t => t.id === schedule.template_id)?.category,
          clinic_name: clinics.find(c => c.id === schedule.clinic_id)?.name,
          assigned_to_name: users.find(u => u.id === schedule.assigned_to)?.name,
          created_by_name: users.find(u => u.id === schedule.created_by)?.name
        }
      });
    } catch (error) {
      console.error('Get audit schedule error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const createAuditSchedule = [
  body('template_id').isInt({ min: 1 }),
  body('clinic_id').isInt({ min: 1 }),
  body('recurrence_pattern').isIn(['daily', 'weekly', 'monthly', 'quarterly', 'six_monthly', 'annually']),
  body('next_due_date').isISO8601(),
  body('assigned_to').optional().isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { template_id, clinic_id, recurrence_pattern, next_due_date, assigned_to } = req.body;
      const userId = (req as any).user.userId;

      // Validate template
      const templates = await Database.findAll('audit_templates', { id: Number(template_id) });
      if (templates.length === 0) return res.status(400).json({ error: 'Invalid template ID' });

      // Validate clinic
      const clinics = await Database.findAll('clinics', { id: Number(clinic_id) });
      if (clinics.length === 0) return res.status(400).json({ error: 'Invalid clinic ID' });

      // Validate assigned_to if provided
      if (assigned_to) {
        const users = await Database.findAll('users', { id: Number(assigned_to) });
        if (users.length === 0) return res.status(400).json({ error: 'Invalid assigned_to user ID' });
      }

      const scheduleId = await Database.insert('audit_schedules', {
        template_id: Number(template_id),
        clinic_id: Number(clinic_id),
        assigned_to: assigned_to || null,
        recurrence_pattern,
        next_due_date,
        last_completed_date: null,
        status: 'active',
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      const schedules = await Database.findAll('audit_schedules', { id: scheduleId });

      res.status(201).json({
        message: 'Audit schedule created successfully',
        schedule: schedules[0]
      });
    } catch (error) {
      console.error('Create audit schedule error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updateAuditSchedule = [
  param('id').isInt({ min: 1 }),
  body('recurrence_pattern').optional().isIn(['daily', 'weekly', 'monthly', 'quarterly', 'six_monthly', 'annually']),
  body('next_due_date').optional().isISO8601(),
  body('assigned_to').optional().isInt({ min: 1 }),
  body('status').optional().isIn(['active', 'paused']),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const scheduleId = Number(req.params.id);
      const { recurrence_pattern, next_due_date, assigned_to, status } = req.body;

      const schedules = await Database.findAll('audit_schedules', { id: scheduleId });
      if (schedules.length === 0) {
        return res.status(404).json({ error: 'Audit schedule not found' });
      }

      const updates: any = { updated_at: new Date().toISOString() };
      if (recurrence_pattern !== undefined) updates.recurrence_pattern = recurrence_pattern;
      if (next_due_date !== undefined) updates.next_due_date = next_due_date;
      if (assigned_to !== undefined) updates.assigned_to = assigned_to === null ? null : assigned_to;
      if (status !== undefined) updates.status = status;

      await Database.updateById('audit_schedules', scheduleId, updates);

      const updated = await Database.findAll('audit_schedules', { id: scheduleId });

      res.json({
        message: 'Audit schedule updated successfully',
        schedule: updated[0]
      });
    } catch (error) {
      console.error('Update audit schedule error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteAuditSchedule = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const scheduleId = Number(req.params.id);
      const schedules = await Database.findAll('audit_schedules', { id: scheduleId });
      if (schedules.length === 0) {
        return res.status(404).json({ error: 'Audit schedule not found' });
      }

      await Database.deleteById('audit_schedules', scheduleId);
      res.json({ message: 'Audit schedule deleted successfully' });
    } catch (error) {
      console.error('Delete audit schedule error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const advanceAuditSchedule = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const scheduleId = Number(req.params.id);
      const schedules = await Database.findAll('audit_schedules', { id: scheduleId });
      if (schedules.length === 0) {
        return res.status(404).json({ error: 'Audit schedule not found' });
      }
      const schedule = schedules[0];

      if (schedule.status !== 'active') {
        return res.status(400).json({ error: 'Cannot advance a paused schedule' });
      }

      // Calculate next due date based on recurrence pattern
      const currentDueDate = new Date(schedule.next_due_date);
      const nextDueDate = new Date(currentDueDate);

      switch (schedule.recurrence_pattern) {
        case 'daily':
          nextDueDate.setDate(nextDueDate.getDate() + 1);
          break;
        case 'weekly':
          nextDueDate.setDate(nextDueDate.getDate() + 7);
          break;
        case 'monthly':
          nextDueDate.setMonth(nextDueDate.getMonth() + 1);
          break;
        case 'quarterly':
          nextDueDate.setMonth(nextDueDate.getMonth() + 3);
          break;
        case 'six_monthly':
          nextDueDate.setMonth(nextDueDate.getMonth() + 6);
          break;
        case 'annually':
          nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
          break;
      }

      // Update schedule
      await Database.updateById('audit_schedules', scheduleId, {
        next_due_date: nextDueDate.toISOString().split('T')[0],
        last_completed_date: schedule.next_due_date,
        updated_at: new Date().toISOString()
      });

      const updated = await Database.findAll('audit_schedules', { id: scheduleId });

      res.json({
        message: 'Audit schedule advanced successfully',
        schedule: updated[0],
        next_due_date: nextDueDate.toISOString().split('T')[0]
      });
    } catch (error) {
      console.error('Advance audit schedule error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
