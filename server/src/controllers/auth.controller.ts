import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { Database } from '../database/db.js';

export const register = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('name').notEmpty().trim(),
  body('role').optional().isIn(['admin', 'manager', 'clinician', 'auditor']),

  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, name, role = 'clinician' } = req.body;

      // Check if user exists
      const existing = await Database.findAll('users', { email });
      if (existing.length > 0) {
        return res.status(400).json({ error: 'User with this email already exists' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Insert user
      const userId = await Database.insert('users', {
        email,
        password_hash: passwordHash,
        name,
        role,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      // Generate JWT
      const token = jwt.sign(
        { userId, email, role },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: process.env.JWT_EXPIRY || '1h' } as any
      );

      res.status(201).json({
        message: 'User registered successfully',
        user: { id: userId, email, name, role },
        token
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const login = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),

  async (req: Request, res: Response) => {
    try {
      console.log('[Backend Login] Received request:', { email: req.body.email });
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.log('[Backend Login] Validation errors:', errors.array());
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      // Find user
      console.log('[Backend Login] Searching for user:', email);
      const users = await Database.findAll('users', { email });
      const user = users[0];
      if (!user) {
        console.log('[Backend Login] User not found');
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Verify password
      console.log('[Backend Login] User found, verifying password');
      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        console.log('[Backend Login] Invalid password');
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate JWT
      console.log('[Backend Login] Password valid, generating token');
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: process.env.JWT_EXPIRY || '1h' } as any
      );

      const { password_hash, ...userWithoutPassword } = user;

      console.log('[Backend Login] Responding with success');
      res.json({
        message: 'Login successful',
        user: userWithoutPassword,
        token
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId;
    console.log('[Backend getProfile] Request from userId:', userId);
    const users = await Database.findAll('users', { id: userId });
    const user = users[0];

    if (!user) {
      console.log('[Backend getProfile] User not found for userId:', userId);
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('[Backend getProfile] Returning user:', user.email);
    res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role, created_at: user.created_at } });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const changePassword = [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),

  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const userId = (req as any).user.userId;
      const { currentPassword, newPassword } = req.body;

      // Get current user
      const users = await Database.findAll('users', { id: userId });
      const user = users[0];
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Verify current password
      const validPassword = await bcrypt.compare(currentPassword, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 10);

      // Update password
      await Database.updateById('users', userId, {
        password_hash: newPasswordHash,
        updated_at: new Date().toISOString()
      });

      res.json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
