import { Router } from 'express';
import * as policyController from '../controllers/policy.controller.js';
import { authenticateToken } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Multer storage for policy file uploads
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

const upload = multer({ storage });

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/policies - Get all policies with search and filters
router.get('/', policyController.getPolicies);

// GET /api/policies/:id - Get a specific policy
router.get('/:id', policyController.getPolicy);

// POST /api/policies - Create a new policy
router.post('/', policyController.createPolicy);

// PUT /api/policies/:id - Update a policy
router.put('/:id', policyController.updatePolicy);

// DELETE /api/policies/:id - Delete a policy
router.delete('/:id', policyController.deletePolicy);

// POST /api/policies/:id/upload - Upload a file (Word, PDF) for a policy
router.post('/:id/upload', upload.single('file'), policyController.uploadPolicyFile);

// GET /api/policies/:id/download - Download policy as PDF/text
router.get('/:id/download', policyController.downloadPolicy);

export default router;
