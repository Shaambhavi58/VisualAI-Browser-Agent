# VisualAI Browser Agent

A privacy-first Chrome extension that monitors consented browser activity, captures relevant screen context, uses AI to summarize user actions, and stores structured events in a database.

## Planned Features

- Page navigation tracking
- Click, scroll, and form-interaction events
- Tab activity monitoring
- Consent-based screenshot capture
- AI-powered visual activity summaries
- Sensitive-field masking
- Pause and resume monitoring
- FastAPI backend
- PostgreSQL event storage
- Activity analytics dashboard

## Technology Stack

- Chrome Extension Manifest V3
- TypeScript
- FastAPI
- PostgreSQL
- Vision AI
- Docker

## Privacy

Monitoring starts only after explicit user consent. Passwords, payment fields, private browsing pages, and configured sensitive websites are excluded.
