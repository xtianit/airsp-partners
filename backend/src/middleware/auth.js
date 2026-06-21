import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

/**
 * Verifies the JWT access token from Authorization header.
 * Attaches req.user = { id, email, role } on success.
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ status: 'error', message: 'Access token required.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verify account still exists and is not banned/suspended
    let userQuery;
    switch (decoded.role) {
      case 'member':
        // 🟢 FIXED: Added ::uuid cast to $1
        userQuery = await query('SELECT id, email, status, role FROM members WHERE id = $1::uuid', [decoded.id]);
        break;
      case 'agent':
        // 🟢 FIXED: Added ::uuid cast to $1
        userQuery = await query('SELECT id, email, status, role FROM agents WHERE id = $1::uuid', [decoded.id]);
        break;
      case 'manager':
      case 'super_admin':
        // 🟢 FIXED: Added ::uuid cast to $1
        userQuery = await query('SELECT id, email, status, role FROM managers WHERE id = $1::uuid', [decoded.id]);
        break;
      default:
        return res.status(403).json({ status: 'error', message: 'Invalid token role.' });
    }

    const user = userQuery.rows[0];
    if (!user) return res.status(401).json({ status: 'error', message: 'Account not found.' });
    if (user.status === 'suspended') return res.status(403).json({ status: 'error', message: 'Account suspended.' });
    if (user.status === 'banned')    return res.status(403).json({ status: 'error', message: 'Account banned.' });

    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ status: 'error', message: 'Access token expired.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ status: 'error', message: 'Invalid access token.' });
  }
};

/**
 * Role guard — call after authenticate()
 * Usage: authorize('manager', 'super_admin')
 */
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ status: 'error', message: 'Insufficient permissions.' });
  }
  next();
};

/**
 * Optional auth — attaches user if token present, but does not block
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    }
  } catch (_) { /* ignore */ }
  next();
};