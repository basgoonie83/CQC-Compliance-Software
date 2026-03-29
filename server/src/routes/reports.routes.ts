import { Router } from 'express';
import {
  generateAuditReport,
  generateCsv,
  getReports,
  deleteReport
} from '../controllers/report.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getReports);
router.post('/audit/:auditId', generateAuditReport);
router.post('/csv/:type', generateCsv); // type: 'audits' or 'actions'
router.delete('/:id', deleteReport);

export default router;
