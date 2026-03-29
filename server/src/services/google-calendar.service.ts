import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

class GoogleCalendarService {
  private oauth2Client: OAuth2Client | null = null;

  constructor() {
    this.initializeOAuth();
  }

  private initializeOAuth() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (clientId && clientSecret && redirectUri) {
      this.oauth2Client = new OAuth2Client(
        clientId,
        clientSecret,
        redirectUri
      );
    } else {
      console.warn('⚠️  Google Calendar credentials not set - calendar sync will be disabled');
    }
  }

  getOAuthUrl(userId: number): string | null {
    if (!this.oauth2Client) return null;

    const state = Buffer.from(JSON.stringify({ userId })).toString('base64');
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar'],
      state
    });
  }

  async getTokenFromCode(code: string) {
    if (!this.oauth2Client) return null;

    const { tokens } = await this.oauth2Client.getToken(code);
    return tokens;
  }

  async getCalendarClient(accessToken: string, refreshToken?: string) {
    if (!this.oauth2Client) return null;

    const client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    client.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken
    });

    return google.calendar({ version: 'v3', auth: client });
  }

  async createEvent(
    calendarClient: any,
    eventData: {
      summary: string;
      description?: string;
      start: { dateTime: string; timeZone?: string };
      end: { dateTime: string; timeZone?: string };
      location?: string;
      attendees?: { email: string }[];
    }
  ): Promise<string> {
    const response = await calendarClient.events.insert({
      calendarId: 'primary',
      requestBody: eventData
    });

    return response.data.id!;
  }

  async updateEvent(
    calendarClient: any,
    eventId: string,
    eventData: {
      summary?: string;
      description?: string;
      start?: { dateTime: string; timeZone?: string };
      end?: { dateTime: string; timeZone?: string };
      location?: string;
    }
  ): Promise<void> {
    await calendarClient.events.update({
      calendarId: 'primary',
      eventId,
      requestBody: eventData
    });
  }

  async deleteEvent(calendarClient: any, eventId: string): Promise<void> {
    await calendarClient.events.delete({
      calendarId: 'primary',
      eventId
    });
  }

  async getEvents(
    calendarClient: any,
    timeMin: string,
    timeMax: string
): Promise<any[]> {
    const response = await calendarClient.events.list({
      calendarId: 'primary',
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime'
    });

    return response.data.items || [];
  }
}

export const googleCalendarService = new GoogleCalendarService();
