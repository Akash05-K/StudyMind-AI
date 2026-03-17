import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Generate JWT
function generateToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// Safe user object (no password)
function safeUser(user) {
  return {
    _id:       user._id,
    username:  user.username,
    email:     user.email,
    avatar:    user.avatar,
    createdAt: user.createdAt,
  };
}

// ── POST /api/auth/register ────────────────────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password)
      return res.status(400).json({ success: false, message: 'All fields are required', data: null });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters', data: null });
    if (username.length < 3)
      return res.status(400).json({ success: false, message: 'Username must be at least 3 characters', data: null });

    // Check existing
    const existingEmail = await User.findOne({ email });
    if (existingEmail)
      return res.status(400).json({ success: false, message: 'Email already registered', data: null });

    const existingUsername = await User.findOne({ username });
    if (existingUsername)
      return res.status(400).json({ success: false, message: 'Username already taken', data: null });

    // Hash password
    const salt     = await bcrypt.genSalt(12);
    const hashed   = await bcrypt.hash(password, salt);

    const user     = await User.create({ username, email, password: hashed });
    const token    = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { token, user: safeUser(user) },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required', data: null });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ success: false, message: 'Invalid email or password', data: null });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid email or password', data: null });

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      data: { token, user: safeUser(user) },
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/auth/me ───────────────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, message: 'User fetched', data: safeUser(req.user) });
});

export default router;
