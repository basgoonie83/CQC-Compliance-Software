import { Request, Response } from 'express';
import { param, validationResult } from 'express-validator';
import { Database } from '../database/db.js';
import { promises as fs } from 'fs';
import multer from 'multer';
import path from 'path';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

export const upload = multer({ storage });

export const uploadFile = async (req: Request, res: Response) => {
  try {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const files = req.files as Express.Multer.File[];
    const auditId = req.body.audit_id ? parseInt(req.body.audit_id) : null;
    const actionId = req.body.action_id ? parseInt(req.body.action_id) : null;
    const userId = (req as any).user.userId;

    const uploadedFiles = [];

    for (const file of files) {
      if (auditId) {
        const audits = await Database.findAll('audits', { id: auditId });
        if (audits.length === 0) {
          return res.status(400).json({ error: `Invalid audit_id: audit ${auditId} not found` });
        }
      }

      if (actionId) {
        const actions = await Database.findAll('actions', { id: actionId });
        if (actions.length === 0) {
          return res.status(400).json({ error: `Invalid action_id: action ${actionId} not found` });
        }
      }

      const attachmentId = await Database.insert('attachments', {
        audit_id: auditId,
        action_id: actionId,
        file_name: file.originalname,
        file_path: file.path,
        file_type: file.mimetype,
        file_size: file.size,
        uploaded_by: userId,
        uploaded_at: new Date().toISOString()
      });

      uploadedFiles.push({
        id: attachmentId,
        original_name: file.originalname,
        file_name: file.filename,
        file_path: `/uploads/${file.filename}`,
        file_type: file.mimetype,
        file_size: file.size,
        uploaded_at: new Date().toISOString()
      });
    }

    res.status(201).json({
      message: `${uploadedFiles.length} file(s) uploaded successfully`,
      files: uploadedFiles
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const downloadFile = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const attachments = await Database.findAll('attachments', { id: Number(req.params.id) });
      const attachment = attachments[0];
      if (!attachment) {
        return res.status(404).json({ error: 'File not found' });
      }

      try {
        await fs.access(attachment.file_path);
      } catch {
        return res.status(404).json({ error: 'File not found on disk' });
      }

      res.download(attachment.file_path, attachment.file_name);
    } catch (error) {
      console.error('Download file error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteFile = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const attachments = await Database.findAll('attachments', { id: Number(req.params.id) });
      const attachment = attachments[0];
      if (!attachment) {
        return res.status(404).json({ error: 'File not found' });
      }

      try {
        await fs.unlink(attachment.file_path);
      } catch (fileError) {
        console.warn('File not found on disk:', fileError);
      }

      await Database.deleteById('attachments', attachment.id);
      res.json({ message: 'File deleted successfully' });
    } catch (error) {
      console.error('Delete file error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
