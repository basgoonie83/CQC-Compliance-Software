import { Router } from 'express';
import {
  upload,
  uploadFile,
  downloadFile,
  deleteFile
} from '../controllers/upload.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Upload endpoint (single or multiple files)
router.post('/', authenticateToken, upload.array('files', 10), uploadFile);

// Download file
router.get('/:id', authenticateToken, downloadFile);

// Delete file
router.delete('/:id', authenticateToken, deleteFile);

export default router;
