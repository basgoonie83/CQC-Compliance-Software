import { Request, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { Database } from '../database/db.js';

export const getClinics = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, active } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let clinics = await Database.findAll('clinics');
    clinics = clinics.filter(c => active === undefined || c.is_active === (active === 'true'));

    // Simple pagination (in-memory)
    const total = clinics.length;
    const start = offset;
    const end = offset + Number(limit);
    const paginated = clinics.slice(start, end);

    res.json({
      clinics: paginated,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get clinics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getClinic = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const clinics = await Database.findAll('clinics', { id: Number(req.params.id) });
      const clinic = clinics[0];
      if (!clinic) {
        return res.status(404).json({ error: 'Clinic not found' });
      }

      res.json({ clinic });
    } catch (error) {
      console.error('Get clinic error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const createClinic = [
  body('name').notEmpty().trim(),
  body('address').optional().trim(),
  body('phone').optional().trim(),
  body('cqc_registration_number').optional().trim(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, address, phone, cqc_registration_number, is_active = true } = req.body;
      const now = new Date().toISOString();

      const clinicId = await Database.insert('clinics', {
        name,
        address: address || null,
        phone: phone || null,
        cqc_registration_number: cqc_registration_number || null,
        is_active: Boolean(is_active),
        created_at: now,
        updated_at: now
      });

      const clinics = await Database.findAll('clinics', { id: clinicId });
      const clinic = clinics[0];

      res.status(201).json({
        message: 'Clinic created successfully',
        clinic
      });
    } catch (error) {
      console.error('Create clinic error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updateClinic = [
  param('id').isInt({ min: 1 }),
  body('name').optional().notEmpty().trim(),
  body('address').optional().trim(),
  body('phone').optional().trim(),
  body('cqc_registration_number').optional().trim(),
  body('is_active').optional().isBoolean(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const clinicId = Number(req.params.id);
      const { name, address, phone, cqc_registration_number, is_active } = req.body;

      // Check if clinic exists
      const clinics = await Database.findAll('clinics', { id: clinicId });
      if (clinics.length === 0) {
        return res.status(404).json({ error: 'Clinic not found' });
      }

      const updates: any = { updated_at: new Date().toISOString() };
      if (name !== undefined) updates.name = name;
      if (address !== undefined) updates.address = address;
      if (phone !== undefined) updates.phone = phone;
      if (cqc_registration_number !== undefined) updates.cqc_registration_number = cqc_registration_number;
      if (is_active !== undefined) updates.is_active = is_active;

      await Database.updateById('clinics', clinicId, updates);

      const updated = await Database.findAll('clinics', { id: clinicId });

      res.json({
        message: 'Clinic updated successfully',
        clinic: updated[0]
      });
    } catch (error) {
      console.error('Update clinic error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteClinic = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const clinicId = Number(req.params.id);

      // Check if clinic exists
      const clinics = await Database.findAll('clinics', { id: clinicId });
      if (clinics.length === 0) {
        return res.status(404).json({ error: 'Clinic not found' });
      }

      // Check if clinic has associated audits
      const audits = await Database.findAll('audits', { clinic_id: clinicId });
      if (audits.length > 0) {
        return res.status(400).json({ error: 'Cannot delete clinic with associated audits' });
      }

      await Database.deleteById('clinics', clinicId);

      res.json({ message: 'Clinic deleted successfully' });
    } catch (error) {
      console.error('Delete clinic error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
