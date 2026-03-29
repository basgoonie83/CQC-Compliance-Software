import { Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { Database } from '../database/db.js';

export const getActions = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, status, priority, assigned_to, audit_id, overdue, template_id, audit_date, source_question_id } = req.query;
    let actions = await Database.findAll('actions');

    if (status) actions = actions.filter(a => a.status === status);
    if (priority) actions = actions.filter(a => a.priority === priority);
    if (assigned_to) actions = actions.filter(a => a.assigned_to === Number(assigned_to));
    if (audit_id) actions = actions.filter(a => a.audit_id === Number(audit_id));
    if (source_question_id) actions = actions.filter(a => a.source_question_id === source_question_id);
    if (overdue === 'true') {
      const now = new Date().toISOString().split('T')[0];
      actions = actions.filter(a => a.status !== 'completed' && a.status !== 'cancelled' && a.due_date && a.due_date < now);
    }

    // Get related data
    const audits = await Database.findAll('audits');
    const clinics = await Database.findAll('clinics');
    const users = await Database.findAll('users');
    const templates = await Database.findAll('audit_templates');

    // Apply advanced filters that require joins
    if (template_id) {
      actions = actions.filter(a => {
        const audit = audits.find(aud => aud.id === a.audit_id);
        return audit && audit.template_id === Number(template_id);
      });
    }
    if (audit_date) {
      actions = actions.filter(a => {
        const audit = audits.find(aud => aud.id === a.audit_id);
        return audit && audit.audit_date === String(audit_date);
      });
    }

    // Sorting by priority then due date
    const priorityOrder = { critical: 1, high: 2, medium: 3, low: 4 };
    actions.sort((a, b) => {
      const p = (priorityOrder[a.priority as keyof typeof priorityOrder] || 5) - (priorityOrder[b.priority as keyof typeof priorityOrder] || 5);
      if (p !== 0) return p;
      return (a.due_date || '').localeCompare(b.due_date || '');
    });

    const offset = (Number(page) - 1) * Number(limit);
    const paginated = actions.slice(offset, offset + Number(limit));

    const enriched = paginated.map(action => {
      const audit = audits.find(a => a.id === action.audit_id);
      const clinic = audit ? clinics.find(c => c.id === audit.clinic_id) : null;
      const template = audit ? templates.find(t => t.id === audit.template_id) : null;

      return {
        ...action,
        audit_title: audit?.notes || `Audit #${action.audit_id}`,
        audit_date: audit?.audit_date,
        template_name: template?.name,
        template_category: template?.category,
        clinic_name: clinic?.name,
        assigned_to_name: users.find(u => u.id === action.assigned_to)?.name
      };
    });

    // Stats
    const allActions = await Database.findAll('actions');
    const stats = {
      total: allActions.length,
      open: allActions.filter(a => a.status === 'open').length,
      in_progress: allActions.filter(a => a.status === 'in_progress').length,
      completed: allActions.filter(a => a.status === 'completed').length,
      overdue: allActions.filter(a => a.status === 'overdue').length
    };

    res.json({
      actions: enriched,
      stats,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: actions.length,
        pages: Math.ceil(actions.length / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get actions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAction = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const actions = await Database.findAll('actions', { id: Number(req.params.id) });
      if (actions.length === 0) {
        return res.status(404).json({ error: 'Action not found' });
      }
      const action = actions[0];

      // Get related data
      const audits = await Database.findAll('audits');
      const clinics = await Database.findAll('clinics');
      const users = await Database.findAll('users');
      const attachments = await Database.findAll('attachments', { action_id: action.id });
      const templates = await Database.findAll('audit_templates');

      const audit = audits.find(a => a.id === action.audit_id);
      const clinic = audit ? clinics.find(c => c.id === audit.clinic_id) : null;
      const template = audit ? templates.find(t => t.id === audit.template_id) : null;

      res.json({
        action: {
          ...action,
          audit_title: audit?.notes || `Audit #${action.audit_id}`,
          audit_date: audit?.audit_date,
          template_name: template?.name,
          template_category: template?.category,
          clinic_name: clinic?.name,
          assigned_to_name: users.find(u => u.id === action.assigned_to)?.name,
          created_by_name: users.find(u => u.id === action.created_by)?.name,
          attachments
        }
      });
    } catch (error) {
      console.error('Get action error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const createAction = [
  body('title').notEmpty().trim(),
  body('description').notEmpty(),
  body('audit_id').optional().isInt({ min: 1 }),
  body('source_question_id').optional().notEmpty().trim(),
  body('priority').optional().isIn(['critical', 'high', 'medium', 'low']),
  body('due_date').optional().isISO8601(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, description, audit_id, source_question_id, priority = 'medium', assigned_to, due_date } = req.body;
      const userId = (req as any).user.userId;
      const now = new Date().toISOString();

      if (audit_id) {
        const audits = await Database.findAll('audits', { id: Number(audit_id) });
        if (audits.length === 0) return res.status(400).json({ error: 'Invalid audit ID' });
      }

      if (assigned_to) {
        const users = await Database.findAll('users', { id: Number(assigned_to) });
        if (users.length === 0) return res.status(400).json({ error: 'Invalid assigned_to user ID' });
      }

      const actionId = await Database.insert('actions', {
        title,
        description,
        audit_id: audit_id || null,
        source_question_id: source_question_id || null,
        priority,
        status: 'open',
        assigned_to: assigned_to || null,
        due_date: due_date || null,
        completion_date: null,
        created_by: userId,
        created_at: now,
        updated_at: now
      });

      const actions = await Database.findAll('actions', { id: actionId });

      res.status(201).json({
        message: 'Action created successfully',
        action: actions[0]
      });
    } catch (error) {
      console.error('Create action error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updateAction = [
  param('id').isInt({ min: 1 }),
  body('title').optional().notEmpty().trim(),
  body('description').optional(),
  body('priority').optional().isIn(['critical', 'high', 'medium', 'low']),
  body('status').optional().isIn(['open', 'in_progress', 'completed', 'overdue']),
  body('due_date').optional().isISO8601(),
  body('completion_date').optional().isISO8601(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const actionId = Number(req.params.id);
      const { title, description, priority, status, assigned_to, due_date, completion_date } = req.body;

      const actions = await Database.findAll('actions', { id: actionId });
      if (actions.length === 0) {
        return res.status(404).json({ error: 'Action not found' });
      }
      const action = actions[0];

      const updates: any = { updated_at: new Date().toISOString() };
      if (title !== undefined) updates.title = title;
      if (description !== undefined) updates.description = description;
      if (priority !== undefined) updates.priority = priority;
      if (status !== undefined) updates.status = status;
      if (assigned_to !== undefined) updates.assigned_to = assigned_to === null ? null : assigned_to;
      if (due_date !== undefined) updates.due_date = due_date;
      if (completion_date !== undefined) updates.completion_date = completion_date;

      if (status === 'completed' && action.status !== 'completed') {
        updates.completion_date = new Date().toISOString().split('T')[0];
      }

      await Database.updateById('actions', actionId, updates);

      const updated = await Database.findAll('actions', { id: actionId });

      res.json({
        message: 'Action updated successfully',
        action: updated[0]
      });
    } catch (error) {
      console.error('Update action error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteAction = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const actionId = Number(req.params.id);
      const actions = await Database.findAll('actions', { id: actionId });
      if (actions.length === 0) {
        return res.status(404).json({ error: 'Action not found' });
      }

      await Database.deleteById('actions', actionId);
      res.json({ message: 'Action deleted successfully' });
    } catch (error) {
      console.error('Delete action error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
