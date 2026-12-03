# Messy Lead Intake & Triage Pipeline

An AI-powered lead intake and triage system that accepts raw lead information, extracts structured data using Groq, validates extracted information, checks email and website details, applies routing rules, and sends qualified leads through webhooks.

**Tech Stack:** Python · FastAPI · Supabase · Groq · Render · HTML · CSS · JavaScript

---

## Project Workflow

```text
Raw Lead Input
      |
      v
Save Raw Lead
      |
      v
LLM Data Extraction (Groq)
      |
      v
Validate Extracted Data
(Remove Invented Values)
      |
      v
DNS / Email / Website Checks
      |
      v
Rule-Based Lead Triage
      |
      v
Determine Lead Status
      |
      v
Webhook for Qualified Leads
```

## Repository Structure

```text
Messy-Lead-Intake/
│
├── README.md
├── DECISIONS.md
├── .gitignore
├── render.yaml
│
├── index.html
├── styles.css
├── app.js
│
└── backend/
    ├── .env.example
    ├── requirements.txt
    ├── schema.sql
    ├── sample_leads.csv
    ├── __init__.py
    ├── config.py
    ├── models.py
    ├── parsing.py
    ├── llm.py
    ├── security.py
    ├── enrich.py
    ├── triage.py
    ├── db.py
    ├── webhook.py
    ├── util.py
    ├── extract_utils.py
    ├── pipeline.py
    ├── csv_input.py
    ├── batch.py
    ├── main.py
    └── tests/
```

## Features

- Accepts raw lead information through an API.
- Extracts structured lead information using Groq LLM.
- Validates extracted values against original input to prevent invented information.
- Checks email domains using DNS/MX lookups.
- Performs website availability checks.
- Applies rule-based lead qualification and routing.
- Stores raw and processed lead information.
- Detects duplicate leads.
- Supports CSV batch uploads.
- Processes batch leads in the background.
- Sends qualified leads through configurable webhooks.
- Tracks webhook delivery attempts.
- Supports lead approval, rejection, retry, and export.
- Provides a web dashboard for interacting with the pipeline.

## 1. Requirements

Install the following before running the project:

- Python 3.12
- Git
- A Groq API key
- A Supabase account (optional for initial testing)

## 2. Run Locally

Clone the repository:

```bash
git clone https://github.com/YOUR_NAME/YOUR_REPO.git
cd YOUR_REPO
```

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```bash
.venv\Scripts\activate
```

For Mac/Linux:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your environment file.

Windows:

```bash
copy .env.example .env
```

Mac/Linux:

```bash
cp .env.example .env
```

Run tests:

```bash
python -m pytest
```

Start the FastAPI application:

```bash
uvicorn main:app --reload
```

Open the following URLs:

- Dashboard: http://localhost:8000
- API documentation: http://localhost:8000/docs
- Health check: http://localhost:8000/health

## 3. Configure Groq

1. Visit https://console.groq.com/keys.
2. Create an API key.
3. Open `backend/.env`.
4. Add your key:

```env
GROQ_API_KEY=your_actual_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

5. Restart the backend server.

Never commit your actual `.env` file to GitHub.

## 4. Configure Supabase

1. Create a project at https://supabase.com.
2. Open the SQL Editor.
3. Copy and execute the contents of `backend/schema.sql`.
4. Navigate to your project's API settings.
5. Copy the Project URL and appropriate secret/service-role key.

Add them to `backend/.env`:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_secret_key
```

Keep the Supabase secret/service-role key strictly on the backend. Never expose it in frontend JavaScript.

If both Supabase settings are empty, the application can use temporary in-memory storage for testing, as configured in the application.

## 5. Environment Variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | Groq API authentication key |
| `GROQ_MODEL` | Groq model used for extraction |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_KEY` | Supabase secret/service-role key |
| `CORS_ORIGINS` | Allowed frontend origins |

See `backend/.env.example` for the environment variable template.

## 6. GitHub Version History

The project can be organized into separate commits to make development progress and changes easier to understand.

Suggested commit groups:

1. Project documentation and Git configuration.
2. Backend configuration, models, and database schema.
3. LLM extraction and validation.
4. Security, enrichment, and triage.
5. Database, webhook, and pipeline.
6. API routes and CSV batch processing.
7. Tests and deployment configuration.
8. Dashboard files.

## 7. Deploy on Render

The project includes a `render.yaml` configuration file.

Deployment steps:

1. Push your repository to GitHub.
2. Sign in to https://render.com.
3. Select **New → Blueprint**.
4. Connect your GitHub repository.
5. Allow Render to read `render.yaml`.
6. Add the required environment variables in Render:

```text
GROQ_API_KEY
SUPABASE_URL
SUPABASE_KEY
```

7. Deploy the application.

The free Render service may sleep when idle, so the first request after inactivity can take longer.

Make sure the build and start commands in `render.yaml` match the actual backend structure.

## 8. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/ingest` | Submit a single lead |
| POST | `/api/batches` | Upload a CSV batch |
| GET | `/api/batches/{id}` | Check batch progress |
| GET | `/api/leads` | List and filter leads |
| GET | `/api/leads/{id}` | View complete lead details |
| POST | `/api/leads/{id}/approve` | Approve a lead |
| POST | `/api/leads/{id}/reject` | Reject a lead |
| POST | `/api/leads/{id}/retry-webhook` | Retry webhook delivery |
| GET | `/api/settings` | View settings |
| PUT | `/api/settings` | Update settings |
| GET | `/api/export.csv` | Export leads as CSV |

Refer to `/docs` in the running application for interactive API documentation.

## 9. Test the API

Example request:

```bash
curl -X POST http://localhost:8000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"source":"email","raw_text":"Hi, I am Neha from FreightPulse (freightpulse.com). Can we talk this week? neha@freightpulse.com"}'
```

A successful new lead submission should return HTTP `201`.
A duplicate lead may return HTTP `200`, while invalid input may return HTTP `400`.

## 10. Project Documentation

- `README.md` — Project overview, setup instructions, features, and deployment.
- `DECISIONS.md` — Architecture decisions, design reasoning, identified bug, and next steps.
- `backend/schema.sql` — Database schema.
- `backend/sample_leads.csv` — Sample lead data for testing.
- `backend/.
LIVE URL :- https://lead-triage-api-7xna.onrender.com/
Curl command:- under api documentation in website
