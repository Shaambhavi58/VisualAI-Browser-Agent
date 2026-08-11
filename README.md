# VisualAI Browser Agent

A privacy-first Chrome extension that monitors consented browser activity, captures the visible browser screen on demand, uses Gemini Vision to understand the user’s current activity, and stores structured events in a database.

## Key Features

- Chrome Extension Manifest V3
- Explicit start, pause, and screen-analysis controls
- Page-view, click, scroll, tab-visibility, and form-interaction tracking
- No capture of typed form values or passwords
- On-demand visible-tab screenshot capture
- Gemini-powered multimodal screen understanding
- FastAPI event-ingestion backend
- SQLAlchemy database persistence
- Offline local event queue with synchronization status
- API-key-protected backend endpoints
- Real-time activity analytics dashboard
- Automated API and privacy tests
- Preserved feature branches and merge commits

## Architecture

```mermaid
flowchart LR
    User["User consent"] --> Extension["Chrome extension"]
    Extension --> Events["Activity collector"]
    Extension --> Capture["Visible-tab capture"]
    Events --> Local["Local fallback queue"]
    Events --> API["FastAPI backend"]
    Capture --> API
    API --> Gemini["Gemini Vision"]
    API --> Database["SQL database"]
    Database --> Dashboard["Activity dashboard"]
```

## Privacy Design

The system is built around explicit consent and user control:

- Monitoring is paused by default.
- The user must explicitly start monitoring.
- Screenshots are captured only after clicking **Analyze current screen**.
- Passwords and entered form values are never recorded.
- Form interactions store only safe metadata.
- Screenshots are processed in memory and are not stored in the database.
- Chrome internal pages are excluded from monitoring and capture.
- Failed events remain in a local fallback queue.
- Monitoring can be paused at any time.

> This project is intended for transparent, consent-based productivity and usability analysis. It must not be used for covert surveillance.

## Activity Event Types

| Event | Description |
|---|---|
| `page_view` | Records a newly loaded page |
| `click` | Records a safe selector and element type |
| `scroll` | Records a throttled scroll percentage |
| `form_interaction` | Records interaction without the entered value |
| `page_visible` | Records when a browser tab becomes visible |
| `page_hidden` | Records when a browser tab becomes hidden |

## Visual AI Output

The vision endpoint returns a structured result:

```json
{
  "summary": "A Wikipedia article about a geographic location is visible.",
  "activity": "Reading an informational article.",
  "page_type": "article",
  "visible_elements": [
    "article heading",
    "navigation sidebar",
    "article content",
    "images"
  ],
  "sensitive_content_detected": false,
  "confidence": 0.94,
  "model": "gemini-3-flash-preview"
}
```

## Technology Stack

### Chrome Extension

- Chrome Extension Manifest V3
- JavaScript
- Chrome Tabs API
- Chrome Storage API
- `captureVisibleTab`

### Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- SQLite for local development
- PostgreSQL-compatible `DATABASE_URL`
- Gemini multimodal API

### Dashboard

- HTML
- CSS
- JavaScript
- Live FastAPI data
- Automatic 15-second refresh

## Project Structure

```text
VisualAI-Browser-Agent/
├── extension/
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── vision.py
│   ├── tests/
│   │   ├── __init__.py
│   │   └── test_api.py
│   ├── requirements.txt
│   └── .env.example
├── dashboard/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── docs/
├── .gitignore
└── README.md
```

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/Shaambhavi58/VisualAI-Browser-Agent.git
cd VisualAI-Browser-Agent
```

### 2. Create the Python environment

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell blocks activation:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

### 3. Configure environment variables

Create the private environment file:

```powershell
Copy-Item .env.example .env
```

Update `backend/.env`:

```env
DATABASE_URL=sqlite:///./visualai.db
API_KEY=visualai-development-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_VISION_MODEL=gemini-3-flash-preview
```

Create a Gemini API key using Google AI Studio.

Never commit `.env` or expose the Gemini API key in the Chrome extension.

### 4. Start FastAPI

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8010 --env-file .env
```

Backend health check:

```text
http://127.0.0.1:8010/health
```

Interactive API documentation:

```text
http://127.0.0.1:8010/docs
```

### 5. Load the Chrome extension

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the repository’s `extension` folder.
5. Pin **VisualAI Browser Agent**.
6. Open a regular `http://` or `https://` website.
7. Click **Start monitoring** to record consented activities.
8. Click **Analyze current screen** for visual analysis.

Chrome internal pages such as `chrome://extensions` cannot be monitored.

### 6. Start the activity dashboard

Open another PowerShell window:

```powershell
cd dashboard
python -m http.server 3001
```

Open:

```text
http://127.0.0.1:3001
```

The dashboard displays:

- Backend connection status
- Total recorded events
- Page-view count
- Click count
- Scroll-event count
- Recent activities
- Event-type filtering
- Automatic refresh every 15 seconds

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | API information |
| `GET` | `/health` | Check API and database health |
| `POST` | `/api/v1/events` | Store an activity event |
| `GET` | `/api/v1/events` | List, paginate, and filter events |
| `POST` | `/api/v1/vision/analyze` | Analyze a consented screenshot |

Protected endpoints require:

```http
X-API-Key: visualai-development-key
```

The default API key is for local demonstration only. Production deployments should use user authentication, short-lived tokens, key rotation, HTTPS, and rate limiting.

## Example Activity Event

```json
{
  "eventType": "scroll",
  "pageUrl": "https://en.wikipedia.org/wiki/Artificial_intelligence",
  "pageTitle": "Artificial intelligence - Wikipedia",
  "timestamp": "2026-08-11T10:00:00Z",
  "tabId": 12,
  "metadata": {
    "scrollPercentage": 52
  }
}
```

## Offline Synchronization

Every event is first saved to Chrome local storage.

- New events initially receive the `pending` status.
- Successfully uploaded events receive the `synced` status.
- If FastAPI is unavailable, the event remains locally available.
- Local storage is limited to the latest 500 events.

This prevents temporary backend failures from immediately discarding browser activity.

## Run Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

The automated tests validate:

- Backend health
- Database connectivity
- API-key protection
- Event persistence
- Event-type filtering
- Privacy-safe form interaction handling
- Password values are not required or stored

## Git History

Development uses independent feature branches and explicit merge commits.

```bash
git log --oneline --graph --decorate --all
```

The repository intentionally preserves the complete history. Merge commits must not be squashed.

Major feature branches include:

- `feature/chrome-extension`
- `feature/backend-api`
- `feature/backend-sync`
- `feature/visual-ai`
- `feature/activity-dashboard`
- `feature/automated-tests`
- `feature/documentation`

## Intended Use Cases

- Personal productivity analytics
- Consented usability studies
- Accessibility research
- Browser workflow understanding
- Customer-support session diagnostics
- AI-assisted browsing summaries
- Navigation and interaction analysis

## Security Notes

- Never commit `.env`.
- Never place Gemini credentials inside extension source code.
- The local development API key must be replaced in production.
- Use HTTPS for deployed environments.
- Add authenticated users and tenant isolation before production use.
- Apply request-size limits and rate limiting.
- Configure retention and deletion policies for activity data.
- Request only the minimum necessary Chrome permissions.

## Limitations

- Backend and dashboard URLs are configured for local development.
- Gemini free-tier quotas and availability may vary.
- Screenshots contain only the visible tab viewport.
- Screenshot analysis requires explicit user action.
- Chrome internal pages cannot be monitored.
- SQLite is intended for local demonstration.
- Production deployment requires database migrations and stronger authentication.

## License

This project is provided for evaluation and educational use.
