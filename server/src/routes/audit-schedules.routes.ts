import { Router } from 'express';
import * as auditScheduleController from '../controllers/audit-schedule.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/audit-schedules - Get all audit schedules with pagination and filters
router.get('/', auditScheduleController.getAuditSchedules);

// GET /api/audit-schedules/:id - Get a specific audit schedule
router.get('/:id', auditScheduleController.getAuditSchedule);

// POST /api/audit-schedules - Create a new audit schedule
router.post('/', auditScheduleController.createAuditSchedule);

// PUT /api/audit-schedules/:id - Update an audit schedule
router.put('/:id', auditScheduleController.updateAuditSchedule);

// DELETE /api/audit-schedules/:id - Delete an audit schedule
router.delete('/:id', auditScheduleController.deleteAuditSchedule);

// POST /api/audit-schedules/:id/advance - Advance the schedule (mark current audit as done and set next due)
router.post('/:id/advance', auditScheduleController.advanceAuditSchedule);

export default router;
