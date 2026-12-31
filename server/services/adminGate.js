const jwt = require('jsonwebtoken');
const AdminAccess = require('../models/AdminAccess');

function signGateToken() {
  return jwt.sign({ purpose: 'admin-gate' }, process.env.JWT_SECRET, { expiresIn: '15m' });
}

function verifyGateToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.purpose !== 'admin-gate') {
    const err = new Error('Invalid admin access session');
    err.status = 401;
    throw err;
  }
  return payload;
}

function requireAdminGate(req, res, next) {
  const token = req.headers['x-admin-gate'] || '';
  if (!token) return res.status(401).json({ message: 'Admin access key required' });
  try {
    verifyGateToken(String(token));
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Admin access session expired. Enter access key again.' });
  }
}

async function isConfigured() {
  return !!(await AdminAccess.exists({ _id: 'singleton' }));
}

module.exports = { signGateToken, verifyGateToken, requireAdminGate, isConfigured };
