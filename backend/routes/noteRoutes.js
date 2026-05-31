import express from 'express';
import {
  uploadNote,
  getAllNotes,
  getNoteById,
  updateNote,
  deleteNote,
} from '../controllers/noteController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { uploadFile } from '../middleware/fileUpload.js';

const router = express.Router();

// Public routes
router.get('/', getAllNotes);
router.get('/:id', getNoteById);

// Admin-only protected routes
router.post('/upload', protectAdmin, uploadFile, uploadNote);
router.post('/', protectAdmin, uploadFile, uploadNote);
router.put('/:id', protectAdmin, uploadFile, updateNote);
router.delete('/:id', protectAdmin, deleteNote);

export default router;
