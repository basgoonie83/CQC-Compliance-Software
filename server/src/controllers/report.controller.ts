import { Request, Response } from 'express';
import { param, validationResult } from 'express-validator';
import { Database } from '../database/db.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import { promises as fsPromises } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');

export const getReports = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const userRole = (req as any).user.role;

    let reports = await Database.findAll('reports');

    // Filter by user unless admin/manager
    if (userRole !== 'admin' && userRole !== 'manager') {
      reports = reports.filter(r => r.generated_by === userId);
    }

    // Sort by generated_at descending
    reports.sort((a, b) => new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime());

    // Enrich with audit and generator info
    const audits = await Database.findAll('audits');
    const users = await Database.findAll('users');

    const enriched = reports.map(report => {
      const audit = audits.find(a => a.id === report.audit_id);
      const generator = users.find(u => u.id === report.generated_by);
      return {
        ...report,
        download_url: `/uploads/${report.file_name}`,
        audit_title: audit ? `${audit.id}: ${audit.notes || 'Audit'}` : `Audit #${report.audit_id}`,
        generated_by_name: generator?.name || 'Unknown'
      };
    });

    res.json({ reports: enriched });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const generateAuditReport = [
  param('auditId').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const auditId = Number(req.params.auditId);
      const userId = (req as any).user.userId;

      // Get audit with all related data
      const audits = await Database.findAll('audits', { id: auditId });
      if (audits.length === 0) {
        return res.status(404).json({ error: 'Audit not found' });
      }
      const audit = audits[0];

      // Get template
      const templates = await Database.findAll('audit_templates', { id: audit.template_id });
      const template = templates[0];

      // Get responses
      const responses = await Database.findAll('audit_responses', { audit_id: auditId });

      // Get clinic
      const clinics = await Database.findAll('clinics', { id: audit.clinic_id });
      const clinic = clinics[0];

      // Get auditor
      const users = await Database.findAll('users', { id: audit.auditor_id });
      const auditor = users[0];

      // Get actions
      const actions = await Database.findAll('actions', { audit_id: auditId });

      // Generate PDF
      const fileName = `audit-report-${auditId}-${Date.now()}.pdf`;
      const filePath = path.join(uploadsDir, fileName);

      await fsPromises.mkdir(uploadsDir, { recursive: true });

      const doc = new PDFDocument({ margin: 50 });

      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      // Header
      doc.fontSize(25).text('CQC Compliance Audit Report', { align: 'center' });
      doc.moveDown();

      // Audit details
      doc.fontSize(12);
      doc.text(`Audit ID: ${audit.id}`);
      doc.text(`Clinic: ${clinic?.name || 'N/A'}`);
      doc.text(`Audit Date: ${audit.audit_date}`);
      doc.text(`Auditor: ${auditor?.name || 'N/A'}`);
      doc.text(`Status: ${audit.status}`);
      if (audit.overall_score !== null) {
        doc.text(`Overall Score: ${audit.overall_score}%`);
      }
      doc.moveDown();

      // Template info
      doc.fontSize(14).text('Audit Template', { underline: true });
      doc.fontSize(12);
      doc.text(`Name: ${template?.name || 'N/A'}`);
      doc.text(`Category: ${template?.category || 'N/A'}`);
      if (template?.description) {
        doc.text(`Description: ${template.description}`);
      }
      doc.moveDown();

      // Questions and responses
      if (template?.questions) {
        doc.fontSize(14).text('Audit Responses', { underline: true });
        doc.moveDown();

        const questions = Array.isArray(template.questions) ? template.questions : [];
        questions.forEach((q: any, index: number) => {
          doc.fontSize(12).text(`${index + 1}. ${q.text}`, { underline: false });

          const response = responses.find((r: any) => r.question_id === q.id);
          if (response) {
            if (response.option_selected !== null && q.options) {
              const selected = q.options[response.option_selected];
              doc.text(`   Response: ${selected?.text || 'N/A'} (Score: ${selected?.score || 'N/A'})`);
            }
            if (response.notes) {
              doc.text(`   Notes: ${response.notes}`);
            }
          } else {
            doc.text('   No response provided');
          }
          doc.moveDown(0.5);
        });
      }

      // Actions
      if (actions.length > 0) {
        doc.addPage();
        doc.fontSize(14).text('Generated Actions', { underline: true });
        doc.moveDown();

        actions.forEach((action: any, index: number) => {
          doc.fontSize(12).text(`${index + 1}. ${action.title}`, { underline: false });
          doc.text(`   Priority: ${action.priority}`);
          doc.text(`   Status: ${action.status}`);
          if (action.due_date) {
            doc.text(`   Due Date: ${action.due_date}`);
          }
          if (action.description) {
            doc.text(`   Description: ${action.description.substring(0, 200)}${action.description.length > 200 ? '...' : ''}`);
          }
          doc.moveDown(0.5);
        });
      }

      // Footer
      doc.switchToPage(1);
      doc.fontSize(8).text(`Generated on ${new Date().toISOString()} by CQC Compliance System`, { align: 'center' });

      doc.end();

      await new Promise((resolve, reject) => {
        writeStream.on('finish', resolve);
        writeStream.on('error', reject);
      });

      // Save report record
      await Database.insert('reports', {
        audit_id: auditId,
        report_type: 'audit_pdf',
        generated_by: userId,
        file_path: filePath,
        file_name: fileName,
        generated_at: new Date().toISOString()
      });

      const reports = await Database.findAll('reports', { audit_id: auditId, report_type: 'audit_pdf' });
      const latestReport = reports[reports.length - 1];

      res.status(201).json({
        message: 'Report generated successfully',
        report: {
          id: latestReport.id,
          file_path: `/uploads/${fileName}`,
          file_name: fileName,
          download_url: `/uploads/${fileName}`,
          audit_id: auditId,
          report_type: 'audit_pdf',
          generated_at: latestReport.generated_at
        }
      });
    } catch (error) {
      console.error('Generate audit report error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const generateCsv = [
  param('type').isIn(['audits', 'actions']),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const type = req.params.type as 'audits' | 'actions';
      const userId = (req as any).user.userId;
      const userRole = (req as any).user.role;

      let data;
      let headers: string[];

      if (type === 'audits') {
        const audits = await Database.findAll('audits');
        const clinics = await Database.findAll('clinics');
        const users = await Database.findAll('users');
        const templates = await Database.findAll('audit_templates');

        data = audits.map(audit => ({
          id: audit.id,
          clinic: clinics.find(c => c.id === audit.clinic_id)?.name || 'N/A',
          template: templates.find(t => t.id === audit.template_id)?.name || 'N/A',
          auditor: users.find(u => u.id === audit.auditor_id)?.name || 'N/A',
          audit_date: audit.audit_date,
          status: audit.status,
          overall_score: audit.overall_score || '',
          notes: audit.notes || ''
        }));

        headers = ['ID', 'Clinic', 'Template', 'Auditor', 'Audit Date', 'Status', 'Overall Score', 'Notes'];
      } else {
        const actions = await Database.findAll('actions');
        const audits = await Database.findAll('audits');
        const users = await Database.findAll('users');
        const allUsers = await Database.findAll('users');

        data = actions.map(action => ({
          id: action.id,
          audit_id: action.audit_id,
          title: action.title,
          priority: action.priority,
          status: action.status,
          assigned_to: allUsers.find(u => u.id === action.assigned_to)?.name || 'Unassigned',
          due_date: action.due_date || '',
          completion_date: action.completion_date || '',
          created_by: allUsers.find(u => u.id === action.created_by)?.name || 'N/A'
        }));

        headers = ['ID', 'Audit ID', 'Title', 'Priority', 'Status', 'Assigned To', 'Due Date', 'Completion Date', 'Created By'];
      }

      // Generate CSV
      const csvContent = [
        headers.join(','),
        ...data.map(row =>
          headers.map(header => {
            const value = String(row[header as keyof typeof row] || '');
            // Escape quotes and wrap in quotes if contains comma or quote
            if (value.includes(',') || value.includes('"') || value.includes('\n')) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          }).join(',')
        )
      ].join('\n');

      const fileName = `${type}-export-${Date.now()}.csv`;
      const filePath = path.join(uploadsDir, fileName);
      await fsPromises.writeFile(filePath, csvContent);

      // Save report record
      await Database.insert('reports', {
        audit_id: type === 'audits' ? null : data.length > 0 ? (data[0] as any).audit_id : null,
        report_type: `${type}_csv`,
        generated_by: userId,
        file_path: filePath,
        file_name: fileName,
        generated_at: new Date().toISOString()
      });

      const reports = await Database.findAll('reports', { report_type: `${type}_csv`, generated_by: userId });
      const latestReport = reports[reports.length - 1];

      res.status(201).json({
        message: 'CSV generated successfully',
        report: {
          id: latestReport.id,
          file_path: `/uploads/${fileName}`,
          file_name: fileName,
          download_url: `/uploads/${fileName}`,
          report_type: `${type}_csv`,
          generated_at: latestReport.generated_at
        }
      });
    } catch (error) {
      console.error('Generate CSV error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteReport = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const reportId = Number(req.params.id);
      const userId = (req as any).user.userId;
      const userRole = (req as any).user.role;

      const reports = await Database.findAll('reports', { id: reportId });
      const report = reports[0];
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }

      // Only admin/manager can delete any report, others only their own
      if (userRole !== 'admin' && userRole !== 'manager' && report.generated_by !== userId) {
        return res.status(403).json({ error: 'Not authorized to delete this report' });
      }

      // Delete file
      try {
        await fsPromises.unlink(report.file_path);
      } catch (fileError) {
        console.warn('Report file not found on disk:', fileError);
      }

      await Database.deleteById('reports', reportId);
      res.json({ message: 'Report deleted successfully' });
    } catch (error) {
      console.error('Delete report error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
