# VisualAI Browser Agent

A privacy-first Chrome extension that monitors consented browser activity, captures the visible browser screen on demand, uses Gemini Vision to understand the user’s current activity, and stores structured events in a database.



\## Key Features



\- Chrome Extension Manifest V3

\- Explicit start, pause, and screen-analysis controls

\- Page-view, click, scroll, tab-visibility, and form-interaction tracking

\- No capture of typed form values or passwords

\- On-demand visible-tab screenshot capture

\- Gemini multimodal screen understanding

\- FastAPI event-ingestion backend

\- SQLAlchemy database persistence

\- Offline local event queue with synchronization status

\- API-key-protected backend endpoints

\- Real-time activity analytics dashboard

\- Automated API and privacy tests

\- Preserved Git feature and merge history



\## Architecture



```mermaid

flowchart LR

&#x20;   User\["User consent"] --> Extension\["Chrome extension"]

&#x20;   Extension --> Events\["Activity collector"]

&#x20;   Extension --> Capture\["Visible-tab capture"]

&#x20;   Events --> Local\["Local fallback queue"]

&#x20;   Events --> API\["FastAPI backend"]

&#x20;   Capture --> API

&#x20;   API --> Gemini\["Gemini Vision"]

&#x20;   API --> Database\["SQL database"]

&#x20;   Database --> Dashboard\["Activity dashboard"]





\## Privacy Design



Monitoring is paused by default.

The user must explicitly start monitoring.

Screenshots are captured only after clicking Analyze current screen.

Passwords and entered form values are never recorded.

Form interactions store only safe metadata.

Screenshots are processed in memory and are not persisted.

Chrome internal pages are excluded.

Failed events remain in a local fallback queue.

Monitoring can be paused at any time.

This project is intended for transparent, consent-based analysis. It must not be used for covert surveillance.



\## Activity Event Types



| Event              | Description                                   |

| ------------------ | --------------------------------------------- |

| `page\_view`        | Records a newly loaded page                   |

| `click`            | Records a safe selector and element type      |

| `scroll`           | Records throttled scroll percentage           |

| `form\_interaction` | Records interaction without the entered value |

| `page\_visible`     | Records when a tab becomes visible            |

| `page\_hidden`      | Records when a tab becomes hidden             |





\## Visual AI Output



{

&#x20; "summary": "A Wikipedia article is visible.",

&#x20; "activity": "Reading an informational article.",

&#x20; "page\_type": "article",

&#x20; "visible\_elements": \[

&#x20;   "article heading",

&#x20;   "navigation",

&#x20;   "article content",

&#x20;   "images"

&#x20; ],

&#x20; "sensitive\_content\_detected": false,

&#x20; "confidence": 0.94,

&#x20; "model": "gemini-3-flash-preview"

}


##Technology Stack



**Chrome Extension**

* Manifest V3
* JavaScript
* Chrome Tabs API
* Chrome Storage API
* captureVisibleTab

**Backend**

* Python
* FastAPI
* SQLAlchemy
* Pydantic
* SQLite for local development
* PostgreSQL-compatible DATABASE\_URL
* Gemini multimodal API

**Dashboard**

* HTML
* CSS
* JavaScript
* Live FastAPI data
* Automatic 15-second refresh



\## Project Structure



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

│   │   ├── main.py

│   │   ├── database.py

│   │   ├── models.py

│   │   ├── schemas.py

│   │   └── vision.py

│   ├── tests/

│   │   └── test\_api.py

│   ├── requirements.txt

│   └── .env.example

├── dashboard/

│   ├── index.html

│   ├── styles.css

│   └── app.js

└── README.md

## Local Setup



1. Clone the repository

git clone https://github.com/Shaambhavi58/VisualAI-Browser-Agent.git

cd VisualAI-Browser-Agent



2\. Configure the backend

cd backend

python -m venv .venv

.\\.venv\\Scripts\\Activate.ps1

pip install -r requirements.txt

Copy-Item .env.example .env

Update backend/.env:
DATABASE\_URL=sqlite:///./visualai.db

API\_KEY=visualai-development-key

GEMINI\_API\_KEY=your-gemini-api-key

GEMINI\_VISION\_MODEL=gemini-3-flash-preview
Never commit .env.


3.Start FastAPI
.\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8010 --env-file .env

API Documentation
http://127.0.0.1:8010/docs


4.Load the Chrome extension

* Open chrome://extensions.
* Enable Developer mode.
* Click Load unpacked.
* Select the repository’s extension folder.
* Pin VisualAI Browser Agent.
* Open a regular website.
* Start monitoring or click Analyze current screen.



5\. Start the dashboard

cd dashboard

python -m http.server 3001

Open:

http://127.0.0.1:3001



\##API Endpoints


| Method | Endpoint                 | Purpose                        |

| ------ | ------------------------ | ------------------------------ |

| `GET`  | `/health`                | Check API and database health  |

| `POST` | `/api/v1/events`         | Store an activity event        |

| `GET`  | `/api/v1/events`         | List and filter events         |

| `POST` | `/api/v1/vision/analyze` | Analyze a consented screenshot |



Protected endpoints require:



X-API-Key: visualai-development-key



The default key is for local demonstration only. Production deployments should use user authentication, key rotation, HTTPS, and rate limiting.



\## Run Tests



cd backend

.\\.venv\\Scripts\\python.exe -m pytest -v



Tests validate:

* Backend and database health
* API-key protection
* Event persistence
* Event-type filtering
* Privacy-safe form interactions



\##Git History



Development uses independent feature branches and explicit merge commits. Merge commits are intentionally preserved and must not be squashed.

git log --oneline --graph --decorate --all



\##Intended Use Cases



* Personal productivity analytics
* Consented usability studies
* Accessibility research
* Browser workflow understanding
* Support-session diagnostics
* AI-assisted browsing summaries



\##Limitations

* Backend and dashboard URLs are configured for local development.
* Gemini free-tier quotas and availability may vary.
* Screenshots contain only the visible tab viewport.
* Chrome internal pages cannot be monitored.
* Production deployment requires stronger authentication and database migrations.



\##License

Provided for evaluation and educational use.

'@ | Set-Content -Encoding UTF8 README.md



Verify it:

```powershell

Get-Content README.md -TotalCount 15










