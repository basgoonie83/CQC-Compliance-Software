import { Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { Database } from '../database/db.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import multer from 'multer';
import PDFDocument from 'pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Multer storage configuration for policy file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'policy-' + uniqueSuffix + ext);
  }
});

export const uploadPolicyFile = [
  // No validation; use multer to parse the file
  async (req: any, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const policyId = Number(req.params.id);
      const userId = req.user.userId;

      // Verify policy exists
      const policies = await Database.findAll('policies', { id: policyId });
      if (policies.length === 0) {
        // Delete uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Policy not found' });
      }

      // Delete old file if exists
      const policy = policies[0];
      if (policy.file_path) {
        try {
          const oldFilePath = path.join(__dirname, '../..', policy.file_path);
          if (fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath);
          }
        } catch (err) {
          console.warn('Failed to delete old policy file:', err);
        }
      }

      // Update policy with new file path
      await Database.updateById('policies', policyId, {
        file_path: `/uploads/${req.file.filename}`,
        updated_at: new Date().toISOString()
      });

      res.json({
        message: 'File uploaded successfully',
        file_path: `/uploads/${req.file.filename}`,
        file_name: req.file.originalname
      });
    } catch (error) {
      console.error('Upload policy file error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const getPolicies = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, category, status, search, created_by } = req.query;
    let policies = await Database.findAll('policies');

    // Apply filters
    if (category) policies = policies.filter(p => p.category === category);
    if (status) policies = policies.filter(p => p.status === status);
    if (created_by) policies = policies.filter(p => p.created_by === Number(created_by));
    if (search) {
      const searchLower = String(search).toLowerCase();
      policies = policies.filter(p =>
        p.title.toLowerCase().includes(searchLower) ||
        p.content.toLowerCase().includes(searchLower) ||
        (p.category && p.category.toLowerCase().includes(searchLower))
      );
    }

    // Get users for enrichment
    const users = await Database.findAll('users');

    // Sort by creation date (newest first)
    policies.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const offset = (Number(page) - 1) * Number(limit);
    const paginated = policies.slice(offset, offset + Number(limit));

    const enriched = paginated.map(policy => ({
      ...policy,
      created_by_name: users.find(u => u.id === policy.created_by)?.name || 'Unknown',
      file_exists: policy.file_path ? fs.existsSync(path.join(__dirname, '../..', policy.file_path)) : false
    }));

    res.json({
      policies: enriched,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: policies.length,
        pages: Math.ceil(policies.length / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get policies error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getPolicy = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const policies = await Database.findAll('policies', { id: Number(req.params.id) });
      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }
      const policy = policies[0];

      // Get creator name
      const users = await Database.findAll('users');
      const policyWithMeta = {
        ...policy,
        created_by_name: users.find(u => u.id === policy.created_by)?.name || 'Unknown',
        file_exists: policy.file_path ? fs.existsSync(path.join(__dirname, '../..', policy.file_path)) : false
      };

      res.json({ policy: policyWithMeta });
    } catch (error) {
      console.error('Get policy error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const createPolicy = [
  body('title').notEmpty().trim(),
  body('content').notEmpty(),
  body('category').notEmpty().trim(),
  body('status').optional().isIn(['draft', 'active', 'archived']),
  body('file_path').optional().notEmpty(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, content, category, status = 'draft', file_path = null } = req.body;
      const userId = (req as any).user.userId;
      const now = new Date().toISOString();

      const policyId = await Database.insert('policies', {
        title,
        content,
        category,
        status,
        file_path,
        version: '1.0',
        created_by: userId,
        created_at: now,
        updated_at: now
      });

      const policies = await Database.findAll('policies', { id: policyId });

      res.status(201).json({
        message: 'Policy created successfully',
        policy: policies[0]
      });
    } catch (error) {
      console.error('Create policy error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updatePolicy = [
  param('id').isInt({ min: 1 }),
  body('title').optional().notEmpty().trim(),
  body('content').optional().notEmpty(),
  body('category').optional().notEmpty().trim(),
  body('status').optional().isIn(['draft', 'active', 'archived']),
  body('version').optional().notEmpty().trim(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const policyId = Number(req.params.id);
      const { title, content, category, status, version } = req.body;

      const policies = await Database.findAll('policies', { id: policyId });
      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      const updates: any = { updated_at: new Date().toISOString() };
      if (title !== undefined) updates.title = title;
      if (content !== undefined) updates.content = content;
      if (category !== undefined) updates.category = category;
      if (status !== undefined) updates.status = status;
      if (version !== undefined) updates.version = version;

      await Database.updateById('policies', policyId, updates);

      const updated = await Database.findAll('policies', { id: policyId });

      res.json({
        message: 'Policy updated successfully',
        policy: updated[0]
      });
    } catch (error) {
      console.error('Update policy error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deletePolicy = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const policyId = Number(req.params.id);
      const policies = await Database.findAll('policies', { id: policyId });
      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }
      const policy = policies[0];

      // Delete associated file if exists
      if (policy.file_path) {
        try {
          const filePath = path.join(__dirname, '../..', policy.file_path);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (fileError) {
          console.warn('Failed to delete policy file:', fileError);
        }
      }

      await Database.deleteById('policies', policyId);
      res.json({ message: 'Policy deleted successfully' });
    } catch (error) {
      console.error('Delete policy error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const downloadPolicy = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const policies = await Database.findAll('policies', { id: Number(req.params.id) });
      if (policies.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }
      const policy = policies[0];

      // Generate PDF using PDFKit
      const doc = new PDFDocument({ margin: 50 });

      // Set response headers
      const filename = `${policy.title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      // Pipe PDF to response
      doc.pipe(res);

      // Add title
      doc.fontSize(20).font('Helvetica-Bold').text(policy.title, { align: 'center' });
      doc.moveDown();

      // Add metadata
      doc.fontSize(10).font('Helvetica');
      doc.text(`Category: ${policy.category}`, { align: 'left' });
      doc.text(`Version: ${policy.version}`, { align: 'left' });
      doc.text(`Status: ${policy.status}`, { align: 'left' });
      doc.moveDown();

      // Content header
      doc.fontSize(12).font('Helvetica-Bold').text('Policy Content:', { underline: true });
      doc.moveDown();

      // Content body
      doc.fontSize(12).font('Helvetica').text(policy.content, {
        align: 'left',
        width: 500,
        lineGap: 4
      });

      doc.end();
    } catch (error) {
      console.error('Download policy error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
