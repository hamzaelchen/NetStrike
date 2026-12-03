# NetStrike dashboard backend

FastAPI + SQLite API serving Suricata alert data for the Day 5 security dashboard.

## Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
```

## Import alert data

A small sample dataset (real alerts captured during Day 4) is included:

```bash
python -m app.ingest data/sample_eve.json
```

To import a real Suricata `eve.json` exported from NetStrike-Target, point the
same command at it instead:

```bash
python -m app.ingest C:\path\to\eve.json
```

## Run the API

```bash
uvicorn app.main:app --reload --port 8000
```

- http://127.0.0.1:8000/api/health
- http://127.0.0.1:8000/api/alerts
- http://127.0.0.1:8000/api/stats
- http://127.0.0.1:8000/docs (interactive Swagger UI)
