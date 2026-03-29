import { Router } from 'express';
import {
  getActions,
  getAction,
  createAction,
  updateAction,
  deleteAction
} from '../controllers/action.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getActions);
router.get('/:id', getAction);
router.post('/', createAction);
router.put('/:id', updateAction);
router.delete('/:id', deleteAction);

export default router;
