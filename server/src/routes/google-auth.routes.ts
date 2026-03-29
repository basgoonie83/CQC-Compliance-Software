import { Router, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { googleCalendarService } from '../services/google-calendar.service.js';
import { Database } from '../database/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Initiate Google Calendar OAuth
router.get('/calendar/authorize', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const authUrl = googleCalendarService.getOAuthUrl(userId);

    if (!authUrl) {
      return res.status(500).json({ error: 'Google Calendar is not configured' });
    }

    res.json({ auth_url: authUrl });
  } catch (error) {
    console.error('Google auth error:', error);
    res.status(500).json({ error: 'Failed to initiate Google Calendar authorization' });
  }
});

// OAuth callback
router.get('/calendar/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    // Get tokens
    const tokens = await googleCalendarService.getTokenFromCode(code as string);
    if (!tokens) {
      return res.status(500).json({ error: 'Failed to exchange code for tokens' });
    }

    // Decode state to get userId
    let userId: number;
    try {
      const decoded = JSON.parse(Buffer.from(state as string, 'base64').toString());
      userId = decoded.userId;
    } catch {
      return res.status(400).json({ error: 'Invalid state parameter' });
    }

    // Update user with tokens
    await Database.updateById('users', userId, {
      google_calendar_id: tokens.access_token,
      google_refresh_token: tokens.refresh_token
    });

    // Create a JWT for the frontend to recognize we're still authenticated
    const user = await Database.findById('users', userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const newToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: process.env.JWT_EXPIRY || '1h' } as any
    );

    // Redirect back to app with token
    res.redirect(`/settings?google_calendar_connected=true&token=${newToken}`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect('/settings?google_calendar_error=true');
  }
});

export default router;
