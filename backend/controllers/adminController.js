import Admin from '../models/Admin.js';
import jwt from 'jsonwebtoken';

/**
 * Generate JWT Token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkeynotesvilla12345', {
    expiresIn: '30d',
  });
};

/**
 * @desc    Register a new admin (one-time or setup)
 * @route   POST /api/admin/register
 * @access  Public
 */
export const registerAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email and password are required' });
    }

    // Check if an admin already exists (marketplace supports single admin)
    const adminExists = await Admin.findOne();
    if (adminExists) {
      return res.status(400).json({ status: 'error', message: 'An admin account already exists. Only one admin is allowed.' });
    }

    const admin = await Admin.create({ email, password });

    res.status(201).json({
      status: 'success',
      data: {
        _id: admin._id,
        email: admin.email,
        token: generateToken(admin._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Auth admin & get token
 * @route   POST /api/admin/login
 * @access  Public
 */
export const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email and password are required' });
    }

    const admin = await Admin.findOne({ email }).select('+password');
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
    }

    res.status(200).json({
      status: 'success',
      data: {
        _id: admin._id,
        email: admin.email,
        token: generateToken(admin._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get admin profile
 * @route   GET /api/admin/profile
 * @access  Private
 */
export const getAdminProfile = async (req, res, next) => {
  try {
    res.status(200).json({
      status: 'success',
      data: {
        _id: req.admin._id,
        email: req.admin.email,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change admin password
 * @route   PUT /api/admin/change-password
 * @access  Private
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ status: 'error', message: 'Current password and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ status: 'error', message: 'New password must be at least 6 characters' });
    }

    // Retrieve admin by ID, selecting password for comparison
    const admin = await Admin.findById(req.admin._id).select('+password');
    if (!admin) {
      return res.status(404).json({ status: 'error', message: 'Admin not found' });
    }

    // Verify current password
    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ status: 'error', message: 'Incorrect current password' });
    }

    // Save new password (pre-save middleware handles hashing)
    admin.password = newPassword;
    await admin.save();

    res.status(200).json({
      status: 'success',
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};
