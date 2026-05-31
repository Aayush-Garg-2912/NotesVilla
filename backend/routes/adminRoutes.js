import express from 'express';
import { registerAdmin, loginAdmin, getAdminProfile, changePassword } from '../controllers/adminController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.get('/profile', protectAdmin, getAdminProfile);
router.put('/change-password', protectAdmin, changePassword);

export default router;
