import { Router } from 'express';
import {
  getClinics,
  getClinic,
  createClinic,
  updateClinic,
  deleteClinic
} from '../controllers/clinic.controller.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getClinics);
router.get('/:id', getClinic);
router.post('/', createClinic); // Should be admin-only
router.put('/:id', updateClinic); // Should be admin-only
router.delete('/:id', deleteClinic); // Should be admin-only

export default router;
