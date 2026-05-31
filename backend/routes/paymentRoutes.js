import express from 'express';
import { createOrder, verifyPayment, getTransactions } from '../controllers/paymentController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for payment initiation and verification
router.post('/create-order', createOrder);
router.post('/verify-payment', verifyPayment);
router.post('/verify', verifyPayment);

// Admin-only route to inspect transactions
router.get('/transactions', protectAdmin, getTransactions);

export default router;
