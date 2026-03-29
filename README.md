# CQC Compliance Management System

A web application for managing compliance audits for mobile IV drip clinics regulated by the Care Quality Commission (CQC) in England.

## Features

- **User Authentication**: Secure login/registration with role-based access control
- **Audit Management**: Create, complete, and track compliance audits with CQC-specific templates
- **Action Tracking**: Automatically generate actions from audit findings and track their completion
- **Calendar Integration**: Sync with Google Calendar for audits, action due dates, and training
- **Reporting**: Generate PDF audit reports and CSV data exports
- **Templates**: Configurable audit templates for multiple CQC domains
- **Evidence Collection**: Attach files to audits and actions for documentation
- **Dashboard**: Overview with KPIs, charts, and recent activity

## Tech Stack

**Frontend:**
- React 18 with TypeScript
- React Router v6
- Vite build tool
- Tailwind CSS for styling
- Recharts for data visualization
- FullCalendar for calendar view
- Lucide React for icons

**Backend:**
- Node.js with Express
- TypeScript
- SQLite database (better-sqlite3)
- JWT authentication
- bcrypt for password hashing
- Google Calendar API integration
- PDFKit for PDF generation

## Project Structure

```
compliance-app/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API service layer
│   │   ├── context/       # React context (Auth)
│   │   ├── types/         # TypeScript definitions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── controllers/   # Request handlers
│   │   ├── middleware/    # Auth, validation
│   │   ├── services/      # Business logic
│   │   ├── database/      # Database layer
│   │   └── app.ts         # Express app
│   ├── database/
│   │   └── initial.sql    # Database schema
│   ├── uploads/           # Uploaded files (created at runtime)
│   ├── package.json
│   └── tsconfig.json
├── package.json           # Root package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

1. Navigate to the project directory
2. Install all dependencies:
   ```bash
   npm run install-all
   ```

3. Set up environment variables:

   **Backend (.env)**
   ```env
   PORT=3001
   NODE_ENV=development
   DATABASE_PATH=./database/compliance.db
   JWT_SECRET=change-this-to-a-secure-random-string
   JWT_EXPIRY=1h
   UPLOAD_DIR=./uploads
   CORS_ORIGIN=http://localhost:5173
   GOOGLE_CLIENT_ID=your-google-client-id  # Optional for calendar sync
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/google/callback
   ```

   **Frontend (.env)**
   ```env
   REACT_APP_API_URL=http://localhost:3001/api
   REACT_APP_GOOGLE_CLIENT_ID=your-google-client-id
   ```

   For Google Calendar OAuth, you'll need to:
   1. Create a project in [Google Cloud Console](https://console.cloud.google.com/)
   2. Enable the Google Calendar API
   3. Create OAuth 2.0 credentials (Web application)
   4. Add `http://localhost:3001/api/auth/google/callback` as an authorized redirect URI

4. Initialize the database (auto-initializes on first run):
   - The database schema will be created automatically when you first run the server

### Running the Application

**Development mode:**
```bash
npm run dev
```

This starts both the backend (port 3001) and frontend (port 5173) concurrently.

**Production build:**
```bash
npm run build
cd server && npm start
```

### Access the Application

- Frontend: http://localhost:5173
- API: http://localhost:3001/api
- API Health Check: http://localhost:3001/api/health

### Default Credentials

After first run, you can log in with the default admin account:

- **Email:** admin@clinic.com
- **Password:** Lovely1983!

**IMPORTANT:** Change the admin password after first login!

## User Roles

- **Admin**: Full system access, user management
- **Manager**: Can create/edit audits, templates, view everything
- **Clinician**: Can complete audits, update actions
- **Auditor**: Can perform audits, but not edit other users' data

## CQC Audit Templates

The system includes pre-configured templates for the six CQC key domains:

1. **Medication Management**
   - IV medication storage and handling
   - Prescription validation
   - Administration protocols
   - Controlled substances

2. **Infection Prevention & Control**
   - Hand hygiene
   - PPE usage
   - Equipment sterilization
   - Mobile unit sanitation

3. **Patient Safety**
   - Patient identification
   - Consent processes
   - Incident reporting
   - Emergency procedures

4. **Staff Training & Competency**
   - IV therapy certification
   - Mandatory training
   - Clinical supervision
   - Competence records

5. **Governance & Risk Management**
   - Clinical governance
   - Risk assessments
   - Complaints handling
   - Quality improvement

6. **Care Environment & Equipment**
   - Vehicle/unit safety
   - Equipment maintenance
   - Emergency equipment
   - Environmental cleanliness

## Usage Workflow

1. **Set Up**: Create clinic record, configure audit templates
2. **Schedule**: Create audit and optionally add to calendar
3. **Conduct**: Perform audit, record responses and evidence
4. **Complete**: Submit audit - actions are auto-generated for low scores
5. **Track**: Monitor action completion in the Actions section
6. **Report**: Generate PDF reports for CQC submission
7. **Review**: Use dashboard for KPIs and trend analysis

## API Endpoints

See the [Plan Document](.claude/plans/rippling-nibbling-sedgewick.md) for complete API documentation.

## Database

Uses SQLite with the following main tables:
- users, clinics, audit_templates, audits, audit_responses
- actions, calendar_events, attachments, reports

## Development Notes

### Running Individual Servers

```bash
# Backend only
cd server && npm run dev

# Frontend only
cd client && npm run dev
```

### Database

The database is stored at `server/database/compliance.db`. You can use any SQLite browser to inspect it.

### File Uploads

Uploaded files are stored in `server/uploads/`. Evidence attached to audits and actions are stored here.

### Google Calendar Integration

To enable calendar sync:
1. Configure Google credentials in .env files
2. Authorize each user from Settings > Calendar Integration
3. Events created in the app will sync to Google Calendar
4. Sync status is shown on each event

## Production Deployment

For production use:

1. Set strong secrets in .env
2. Set NODE_ENV=production
3. Use a proper PostgreSQL/MySQL database instead of SQLite
4. Enable HTTPS
5. Set up proper backup for database and uploaded files
6. Consider using PM2 or similar for process management
7. Configure CORS properly for your domain
8. Implement email notifications for due actions

## Future Enhancements

- Real-time notifications with WebSockets
- Mobile app (React Native) for field use
- Email reminders for overdue actions
- Photo evidence with annotation
- Multi-clinic support
- Advanced analytics with trend analysis
- Voice-to-text for audit responses
- Barcode/QR code scanning for equipment

## License

MIT

## Support

For issues or questions, please contact your system administrator.
