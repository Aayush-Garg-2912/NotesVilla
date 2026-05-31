import Razorpay from 'razorpay';
import crypto from 'crypto';
import Transaction from '../models/Transaction.js';
import Note from '../models/Note.js';

// Initialize Razorpay SDK instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_12345',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_secret_12345',
});

/**
 * @desc    Initiate a purchase (Create Razorpay Order)
 * @route   POST /api/payments/create-order
 * @access  Public
 */
export const createOrder = async (req, res, next) => {
  try {
    const { email, noteId } = req.body;

    if (!email || !noteId) {
      return res.status(400).json({ status: 'error', message: 'Email and Note ID are required' });
    }

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ status: 'error', message: 'Note not found' });
    }

    // Razorpay amount is expected in the smallest currency unit (paise for INR)
    const amountInPaise = Math.round(note.price * 100);

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_${noteId.toString().substring(0, 5)}_${Date.now()}`,
    };

    // Create Razorpay Order via SDK
    const order = await razorpay.orders.create(options);

    // Save pending Transaction record to MongoDB
    const transaction = await Transaction.create({
      email,
      noteId,
      amount: note.price,
      razorpayOrderId: order.id,
      status: 'pending',
    });

    res.status(201).json({
      status: 'success',
      data: {
        transactionId: transaction._id,
        amount: transaction.amount,
        razorpayOrderId: order.id,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID, // Send key ID to client to launch payment modal
      },
    });
  } catch (error) {
    console.error(`[Razorpay Order Error] ${error.message}`);
    next(error);
  }
};

/**
 * @desc    Verify payment signature and update transaction status
 * @route   POST /api/payments/verify
 * @access  Public
 */
export const verifyPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        status: 'error',
        message: 'Order ID, Payment ID, and Signature are required for verification',
      });
    }

    // Generate expected signature
    const text = `${razorpayOrderId}|${razorpayPaymentId}`;
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'rzp_secret_12345';
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(text)
      .digest('hex');

    // Find the corresponding pending transaction
    const transaction = await Transaction.findOne({ razorpayOrderId });
    if (!transaction) {
      return res.status(404).json({
        status: 'error',
        message: 'Transaction record not found for this order',
      });
    }

    // Compare signatures
    if (expectedSignature === razorpaySignature) {
      // Payment Successful
      transaction.razorpayPaymentId = razorpayPaymentId;
      transaction.status = 'success';
      await transaction.save();

      return res.status(200).json({
        status: 'success',
        message: 'Payment verified and transaction succeeded',
        data: transaction,
      });
    } else {
      // Signature mismatch (Payment Tampered or Failed)
      transaction.status = 'failed';
      await transaction.save();

      return res.status(400).json({
        status: 'error',
        message: 'Payment verification failed. Invalid signature.',
      });
    }
  } catch (error) {
    console.error(`[Razorpay Verify Error] ${error.message}`);
    next(error);
  }
};

/**
 * @desc    Get all transactions (Admin only)
 * @route   GET /api/payments/transactions
 * @access  Private (Admin only)
 */
export const getTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find()
      .populate('noteId', 'title subject price')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      results: transactions.length,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
};
