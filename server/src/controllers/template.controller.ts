import { Request, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { Database } from '../database/db.js';

export const getTemplates = async (req: Request, res: Response) => {
  try {
    const { category, active } = req.query;
    let templates = await Database.findAll('audit_templates');

    if (category) {
      templates = templates.filter(t => t.category === category);
    }
    if (active !== undefined) {
      const isActive = active === 'true';
      templates = templates.filter(t => t.is_active === isActive);
    }

    templates.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

    res.json({ templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getTemplate = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const templates = await Database.findAll('audit_templates', { id: Number(req.params.id) });
      if (templates.length === 0) {
        return res.status(404).json({ error: 'Template not found' });
      }

      res.json({ template: templates[0] });
    } catch (error) {
      console.error('Get template error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const createTemplate = [
  body('name').notEmpty().trim(),
  body('category').notEmpty().trim(),
  body('description').optional().trim(),
  body('questions').isArray({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, category, description, questions } = req.body;
      const createdBy = (req as any).user.userId;
      const now = new Date().toISOString();

      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'At least one question is required' });
      }

      const templateId = await Database.insert('audit_templates', {
        name,
        category,
        description: description || null,
        questions,
        created_by: createdBy,
        is_active: true,
        created_at: now,
        updated_at: now
      });

      const templates = await Database.findAll('audit_templates', { id: templateId });

      res.status(201).json({
        message: 'Template created successfully',
        template: templates[0]
      });
    } catch (error) {
      console.error('Create template error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updateTemplate = [
  param('id').isInt({ min: 1 }),
  body('name').optional().notEmpty().trim(),
  body('category').optional().notEmpty().trim(),
  body('description').optional().trim(),
  body('questions').optional().isArray({ min: 1 }),
  body('is_active').optional().isBoolean(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const templateId = Number(req.params.id);
      const templates = await Database.findAll('audit_templates', { id: templateId });
      if (templates.length === 0) {
        return res.status(404).json({ error: 'Template not found' });
      }

      const { name, category, description, questions, is_active } = req.body;
      const updates: any = { updated_at: new Date().toISOString() };

      if (name !== undefined) updates.name = name;
      if (category !== undefined) updates.category = category;
      if (description !== undefined) updates.description = description;
      if (questions !== undefined) {
        if (!Array.isArray(questions) || questions.length === 0) {
          return res.status(400).json({ error: 'Questions must be a non-empty array' });
        }
        updates.questions = questions;
      }
      if (is_active !== undefined) updates.is_active = is_active;

      await Database.updateById('audit_templates', templateId, updates);

      const updated = await Database.findAll('audit_templates', { id: templateId });

      res.json({
        message: 'Template updated successfully',
        template: updated[0]
      });
    } catch (error) {
      console.error('Update template error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteTemplate = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const templateId = Number(req.params.id);

      const templates = await Database.findAll('audit_templates', { id: templateId });
      if (templates.length === 0) {
        return res.status(404).json({ error: 'Template not found' });
      }

      // Check if template is used in any audits
      const audits = await Database.findAll('audits', { template_id: templateId });
      if (audits.length > 0) {
        return res.status(400).json({ error: 'Cannot delete template used in audits' });
      }

      await Database.deleteById('audit_templates', templateId);

      res.json({ message: 'Template deleted successfully' });
    } catch (error) {
      console.error('Delete template error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
