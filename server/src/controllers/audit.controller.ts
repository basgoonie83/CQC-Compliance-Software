import { Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { Database } from '../database/db.js';

export const getAudits = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, status, clinic_id, auditor_id, start_date, end_date } = req.query;
    let audits = await Database.findAll('audits');

    if (status) audits = audits.filter(a => a.status === status);
    if (clinic_id) audits = audits.filter(a => a.clinic_id === Number(clinic_id));
    if (auditor_id) audits = audits.filter(a => a.auditor_id === Number(auditor_id));
    if (start_date || end_date) {
      audits = audits.filter(a => {
        const auditDate = a.audit_date;
        if (start_date && end_date) return auditDate >= start_date && auditDate <= end_date;
        if (start_date) return auditDate >= start_date;
        if (end_date) return auditDate <= end_date;
        return true;
      });
    }

    // Enrich with related data
    const templates = await Database.findAll('audit_templates');
    const clinics = await Database.findAll('clinics');
    const users = await Database.findAll('users');

    audits = audits.sort((a, b) => new Date(b.audit_date).getTime() - new Date(a.audit_date).getTime());

    const offset = (Number(page) - 1) * Number(limit);
    const paginated = audits.slice(offset, offset + Number(limit));

    const enriched = paginated.map(audit => ({
      ...audit,
      template_name: templates.find(t => t.id === audit.template_id)?.name,
      template_category: templates.find(t => t.id === audit.template_id)?.category,
      clinic_name: clinics.find(c => c.id === audit.clinic_id)?.name,
      auditor_name: users.find(u => u.id === audit.auditor_id)?.name
    }));

    res.json({
      audits: enriched,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: audits.length,
        pages: Math.ceil(audits.length / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get audits error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAudit = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const audits = await Database.findAll('audits', { id: Number(req.params.id) });
      if (audits.length === 0) {
        return res.status(404).json({ error: 'Audit not found' });
      }
      const audit = audits[0];

      // Get template
      const templates = await Database.findAll('audit_templates', { id: audit.template_id });
      const template = templates[0];

      // Get responses
      const responses = await Database.findAll('audit_responses', { audit_id: audit.id });

      // Get attachments
      const attachments = await Database.findAll('attachments', { audit_id: audit.id });

      // Get clinics and users for names
      const clinics = await Database.findAll('clinics', { id: audit.clinic_id });
      const users = await Database.findAll('users', { id: audit.auditor_id });

      // Get actions
      const actions = await Database.findAll('actions', { audit_id: audit.id });
      const allUsersList = await Database.findAll('users');
      const actionsWithNames = actions.map(a => ({
        ...a,
        assigned_to_name: allUsersList.find(u => u.id === a.assigned_to)?.name
      }));

      res.json({
        audit: {
          ...audit,
          template_questions: template?.questions || null,
          clinic_name: clinics[0]?.name,
          auditor_name: users[0]?.name,
          responses,
          attachments,
          actions: actionsWithNames
        }
      });
    } catch (error) {
      console.error('Get audit error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const createAudit = [
  body('template_id').optional().isInt({ min: 1 }),
  body('clinic_id').isInt({ min: 1 }),
  body('audit_date').isISO8601(),
  body('auditor_id').optional().isInt({ min: 1 }),
  body('notes').optional().trim(),
  body('schedule_id').optional().isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { template_id, clinic_id, audit_date, auditor_id, notes, schedule_id } = req.body;
      const userId = (req as any).user.userId;
      const auditor = auditor_id || userId;
      const now = new Date().toISOString();

      // Validate template if provided
      if (template_id) {
        const templates = await Database.findAll('audit_templates', { id: Number(template_id) });
        if (templates.length === 0) return res.status(400).json({ error: 'Invalid template ID' });
      }

      // Validate clinic
      const clinics = await Database.findAll('clinics', { id: Number(clinic_id) });
      if (clinics.length === 0) return res.status(400).json({ error: 'Invalid clinic ID' });

      // Validate schedule_id if provided
      if (schedule_id) {
        const schedules = await Database.findAll('audit_schedules', { id: Number(schedule_id) });
        if (schedules.length === 0) return res.status(400).json({ error: 'Invalid schedule ID' });
      }

      const auditId = await Database.insert('audits', {
        template_id: template_id || null,
        clinic_id: Number(clinic_id),
        audit_date,
        auditor_id: auditor,
        status: 'planned',
        overall_score: null,
        notes: notes || null,
        evidence_links: null,
        schedule_id: schedule_id || null,
        created_at: now,
        updated_at: now
      });

      const audits = await Database.findAll('audits', { id: auditId });

      res.status(201).json({
        message: 'Audit created successfully',
        audit: audits[0]
      });
    } catch (error) {
      console.error('Create audit error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updateAudit = [
  param('id').isInt({ min: 1 }),
  body('audit_date').optional().isISO8601(),
  body('notes').optional().trim(),
  body('status').optional().isIn(['planned', 'in_progress', 'completed', 'cancelled']),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const auditId = Number(req.params.id);
      const { audit_date, notes, status } = req.body;

      const audits = await Database.findAll('audits', { id: auditId });
      if (audits.length === 0) {
        return res.status(404).json({ error: 'Audit not found' });
      }
      const audit = audits[0];

      if (audit.status === 'completed' && status !== 'completed') {
        return res.status(400).json({ error: 'Cannot modify a completed audit' });
      }

      const updates: any = { updated_at: new Date().toISOString() };
      if (audit_date !== undefined) updates.audit_date = audit_date;
      if (notes !== undefined) updates.notes = notes;
      if (status !== undefined) updates.status = status;

      await Database.updateById('audits', auditId, updates);

      const updated = await Database.findAll('audits', { id: auditId });

      res.json({
        message: 'Audit updated successfully',
        audit: updated[0]
      });
    } catch (error) {
      console.error('Update audit error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteAudit = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const auditId = Number(req.params.id);
      const audits = await Database.findAll('audits', { id: auditId });
      if (audits.length === 0) {
        return res.status(404).json({ error: 'Audit not found' });
      }

      await Database.deleteById('audits', auditId);
      res.json({ message: 'Audit deleted successfully' });
    } catch (error) {
      console.error('Delete audit error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const completeAudit = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const auditId = Number(req.params.id);
      const audits = await Database.findAll('audits', { id: auditId });
      if (audits.length === 0) {
        return res.status(404).json({ error: 'Audit not found' });
      }
      const audit = audits[0];

      if (audit.status === 'completed') {
        return res.status(400).json({ error: 'Audit already completed' });
      }

      // Get template and responses
      const templates = await Database.findAll('audit_templates', { id: audit.template_id });
      const template = templates[0];
      const responses = await Database.findAll('audit_responses', { audit_id: auditId });

      // Calculate score
      const questions = template?.questions || [];
      const scoredQuestions = questions.filter((q: any) =>
        q.type === 'multiple_choice' && q.options && q.scoring
      );

      let totalScore = 0;
      let maxScore = 0;
      if (scoredQuestions.length > 0) {
        scoredQuestions.forEach((q: any) => {
          const response = responses.find((r: any) => r.question_id === q.id);
          if (response && response.option_selected !== null) {
            const opt = q.options[response.option_selected];
            if (opt) totalScore += opt.score || 0;
          }
          const maxOpt = Math.max(...q.options.map((o: any) => o.score || 0));
          maxScore += maxOpt;
        });
      }

      const overallScore = maxScore > 0 ? Number(((totalScore / maxScore) * 100).toFixed(2)) : null;

      // Update audit
      await Database.updateById('audits', auditId, {
        status: 'completed',
        overall_score: overallScore,
        updated_at: new Date().toISOString()
      });

      // Generate actions for low scores
      if (overallScore && overallScore < 70) {
        const userId = (req as any).user.userId;
        scoredQuestions.forEach((q: any) => {
          const response = responses.find((r: any) => r.question_id === q.id);
          if (response && response.option_selected !== null) {
            const opt = q.options[response.option_selected];
            const optScore = opt?.score || 0;
            const qMax = Math.max(...q.options.map((o: any) => o.score || 0));
            const qScore = qMax > 0 ? (optScore / qMax) * 100 : 0;

            if (qScore < 70) {
              const dueDate = new Date();
              dueDate.setDate(dueDate.getDate() + 14);
              Database.insert('actions', {
                audit_id: auditId,
                source_question_id: q.id,
                title: `Address finding: ${q.text.substring(0, 100)}`,
                description: `Question: ${q.text}\nResponse: ${opt?.text || 'N/A'}\nRecommendation: Review this compliance area and implement corrective actions to meet CQC standards.`,
                priority: qScore < 50 ? 'high' : 'medium',
                status: 'open',
                assigned_to: null,
                due_date: dueDate.toISOString().split('T')[0],
                completion_date: null,
                created_by: userId,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              }).catch(console.error);
            }
          }
        });
      }

      // If this audit is linked to a schedule, advance the schedule and create next audit
      if (audit.schedule_id) {
        const schedules = await Database.findAll('audit_schedules', { id: audit.schedule_id });
        if (schedules.length > 0) {
          const schedule = schedules[0];
          if (schedule.status === 'active') {
            // Calculate next due date
            const currentDue = new Date(schedule.next_due_date);
            const nextDue = new Date(currentDue);
            switch (schedule.recurrence_pattern) {
              case 'daily':
                nextDue.setDate(nextDue.getDate() + 1);
                break;
              case 'weekly':
                nextDue.setDate(nextDue.getDate() + 7);
                break;
              case 'monthly':
                nextDue.setMonth(nextDue.getMonth() + 1);
                break;
              case 'quarterly':
                nextDue.setMonth(nextDue.getMonth() + 3);
                break;
              case 'six_monthly':
                nextDue.setMonth(nextDue.getMonth() + 6);
                break;
              case 'annually':
                nextDue.setFullYear(nextDue.getFullYear() + 1);
                break;
            }

            // Update schedule
            await Database.updateById('audit_schedules', schedule.id, {
              next_due_date: nextDue.toISOString().split('T')[0],
              last_completed_date: currentDue.toISOString().split('T')[0],
              updated_at: new Date().toISOString()
            });

            // Create next planned audit
            const userId = (req as any).user.userId;
            await Database.insert('audits', {
              template_id: schedule.template_id,
              clinic_id: schedule.clinic_id,
              audit_date: nextDue.toISOString().split('T')[0],
              auditor_id: schedule.assigned_to || userId,
              status: 'planned',
              overall_score: null,
              notes: `Auto-created from recurring schedule (original audit #{auditId})`,
              evidence_links: null,
              schedule_id: schedule.id,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          }
        }
      }

      const updatedAudit = (await Database.findAll('audits', { id: auditId }))[0];
      const generatedActions = await Database.findAll('actions', { audit_id: auditId });

      res.json({
        message: 'Audit completed successfully',
        audit: updatedAudit,
        overall_score: overallScore,
        actions_created: generatedActions.length
      });
    } catch (error) {
      console.error('Complete audit error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const submitAuditResponses = [
  param('id').isInt({ min: 1 }),
  body('responses').isArray({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const auditId = Number(req.params.id);
      const { responses } = req.body;

      // Check audit exists
      const audits = await Database.findAll('audits', { id: auditId });
      if (audits.length === 0) {
        return res.status(404).json({ error: 'Audit not found' });
      }
      const audit = audits[0];

      if (audit.status === 'completed') {
        return res.status(400).json({ error: 'Cannot modify responses of a completed audit' });
      }

      // Get template questions
      const templates = await Database.findAll('audit_templates', { id: audit.template_id });
      const template = templates[0];
      const questionIds = (template?.questions || []).map((q: any) => q.id);

      // Validate question IDs
      const invalid = responses.filter((r: any) => !questionIds.includes(r.question_id));
      if (invalid.length > 0) {
        return res.status(400).json({ error: 'Invalid question IDs in responses' });
      }

      // Delete existing responses
      const allResponses = await Database.findAll('audit_responses');
      for (const r of allResponses) {
        if (r.audit_id === auditId) {
          await Database.deleteById('audit_responses', r.id);
        }
      }

      // Insert new responses
      for (const r of responses) {
        await Database.insert('audit_responses', {
          audit_id: auditId,
          question_id: r.question_id,
          response: r.response || null,
          option_selected: r.option_selected !== undefined ? r.option_selected : null,
          notes: r.notes || null,
          evidence_file_path: r.evidence_file_path || null,
          created_at: new Date().toISOString()
        });
      }

      res.json({
        message: 'Audit responses saved successfully',
        responses_count: responses.length
      });
    } catch (error) {
      console.error('Submit responses error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
