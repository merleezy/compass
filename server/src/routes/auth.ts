import express from 'express';
import {
  register,
  login,
  logout,
  getCurrentUser,
  updateProfile,
  updatePassword,
} from '../controllers/authController.js';
import requireAuth from '../middleware/requireAuth.js';
import authLimiter from '../middleware/authLimiter.js';

const router = express.Router();

// authLimiter guards only the routes that accept a password. /me and /logout
// are deliberately unlimited: /me runs on every page load, and rate-limiting
// session restore locks legitimate users out.
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);
router.patch('/me', requireAuth, updateProfile);
router.patch('/password', authLimiter, requireAuth, updatePassword);

export default router;
