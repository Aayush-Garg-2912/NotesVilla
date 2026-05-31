import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

/**
 * Middleware to protect routes and verify admin authorization
 */
export const protectAdmin = async (req, res, next) => {
  let token;

  // Check for Authorization header with Bearer token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Extract token
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkeynotesvilla12345');

      // Find the admin from token payload
      const admin = await Admin.findById(decoded.id).select('-password');
      if (!admin) {
        return res.status(401).json({
          status: 'error',
          message: 'Not authorized, admin not found',
        });
      }

      // Attach admin to request object
      req.admin = admin;
      return next();
    } catch (error) {
      console.error(`[Auth] Token verification failed: ${error.message}`);
      return res.status(401).json({
        status: 'error',
        message: 'Not authorized, token failed',
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Not authorized, no token provided',
    });
  }
};
