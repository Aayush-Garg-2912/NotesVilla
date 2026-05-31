import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    email: {
      type: String, // Storing customer email
      required: [true, 'Please provide the customer email'],
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    noteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Note',
      required: [true, 'Please provide the referenced Note ID'],
    },
    amount: {
      type: Number,
      required: [true, 'Please specify the transaction amount'],
      min: [0, 'Transaction amount cannot be negative'],
    },
    razorpayOrderId: {
      type: String,
      required: [true, 'Razorpay Order ID is required'],
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'success', 'failed'],
        message: '{VALUE} is not a valid transaction status',
      },
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Optimize queries on email and status
transactionSchema.index({ email: 1, status: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
