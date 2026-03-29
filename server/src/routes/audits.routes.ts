import { Router } from 'express';
import {
  getAudits,
  getAudit,
  createAudit,
  updateAudit,
  deleteAudit,
  completeAudit,
  submitAuditResponses
} from '../controllers/audit.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getAudits);
router.get('/:id', getAudit);
router.post('/', createAudit);
router.put('/:id', updateAudit);
router.delete('/:id', deleteAudit);
router.post('/:id/responses', submitAuditResponses);
router.post('/:id/complete', completeAudit);

export default router;
