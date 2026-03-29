import { Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import { Database } from '../database/db.js';

export const getUsers = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, role } = req.query;
    let users = await Database.findAll('users');

    if (role) {
      users = users.filter(u => u.role === role);
    }

    // Pagination
    const offset = (Number(page) - 1) * Number(limit);
    const total = users.length;
    const paginated = users.slice(offset, offset + Number(limit));

    res.json({
      users: paginated,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUser = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const users = await Database.findAll('users', { id: Number(req.params.id) });
      const user = users[0];
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Get action stats
      const actions = await Database.findAll('actions', { assigned_to: user.id });
      const stats = {
        total: actions.length,
        open: actions.filter(a => a.status === 'open').length,
        in_progress: actions.filter(a => a.status === 'in_progress').length,
        completed: actions.filter(a => a.status === 'completed').length,
        overdue: actions.filter(a => a.status === 'overdue').length
      };

      res.json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role, created_at: user.created_at },
        stats
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const updateUser = [
  param('id').isInt({ min: 1 }),
  body('name').optional().notEmpty().trim(),
  body('role').optional().isIn(['admin', 'manager', 'clinician', 'auditor']),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const userId = Number(req.params.id);
      const { name, role } = req.body;

      const users = await Database.findAll('users', { id: userId });
      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const updates: any = { updated_at: new Date().toISOString() };
      if (name !== undefined) updates.name = name;
      if (role !== undefined) updates.role = role;

      await Database.updateById('users', userId, updates);

      const updated = await Database.findAll('users', { id: userId });

      res.json({
        message: 'User updated successfully',
        user: { id: updated[0].id, email: updated[0].email, name: updated[0].name, role: updated[0].role, created_at: updated[0].created_at, updated_at: updated[0].updated_at }
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];

export const deleteUser = [
  param('id').isInt({ min: 1 }),
  async (req: Request, res: Response) => {
    try {
      const userId = Number(req.params.id);
      const requestingUser = (req as any).user;

      if (requestingUser.userId === userId) {
        return res.status(400).json({ error: 'Cannot delete your own account' });
      }

      const users = await Database.findAll('users', { id: userId });
      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = users[0];
      if (user.role === 'admin') {
        const allAdmins = await Database.findAll('users', { role: 'admin' });
        if (allAdmins.length <= 1) {
          return res.status(400).json({ error: 'Cannot delete the only admin user' });
        }
      }

      // Check if user has assigned actions
      const actions = await Database.findAll('actions', { assigned_to: userId });
      if (actions.length > 0) {
        return res.status(400).json({ error: 'Cannot delete user with assigned actions' });
      }

      // Check if user created audits
      const audits = await Database.findAll('audits', { auditor_id: userId });
      if (audits.length > 0) {
        return res.status(400).json({ error: 'Cannot delete user with associated audits' });
      }

      await Database.deleteById('users', userId);

      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
];
