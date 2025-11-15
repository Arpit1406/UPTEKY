# Feedback API Backend

Express.js API for Feedback Management Dashboard.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

- `POST /api/feedback` - Add new feedback
- `GET /api/feedback` - Get all feedbacks
- `GET /api/stats` - Get analytics data
- `GET /health` - Health check

## Database

Uses SQLite database (`feedback.db`) that is automatically created on first run.

## Deployment

The backend can be deployed to Render, Railway, or Cyclic. Make sure to set the PORT environment variable.

