# Day 5 — Security dashboard (Suricata alerts)

Stack: **FastAPI** (backend API) + **React/Vite** (frontend) + **SQLite** (storage).
Scope: Suricata alerts only (Nmap scan, SSH brute force, SQL injection — the three
attack classes detected in Day 4).

## Architecture

```
backend/
  app/
    database.py   # SQLite schema + connection helper
    ingest.py      # parses Suricata eve.json -> inserts rows into the alerts table
    main.py        # FastAPI app: /api/alerts, /api/stats
  data/
    sample_eve.json   # real alert events captured during Day 4 (Nmap/SSH/SQLi)
    netstrike.db       # created on first run
  requirements.txt

frontend/
  src/
    api.js              # fetch helpers for the backend
    App.jsx             # page layout, filters, pagination
    components/
      StatsPanel.jsx    # KPI cards + severity/signature bar charts
      AlertsTable.jsx   # paginated alert table
```

## How the data gets in

The isolated lab network (NetStrike-Target / NetStrike-Kali) has no internet
access, so the dashboard isn't fed live over the network. Instead:

1. Suricata writes alerts to `/var/log/suricata/eve.json` on NetStrike-Target.
2. That file is exported out of the VM (e.g. via a VMware shared folder, or by
   copying the relevant lines out as done for the Day 4 report) onto the host.
3. `python -m app.ingest <path-to-eve.json>` parses it and loads every
   `event_type: alert` record into the `alerts` SQLite table.

For this first version, `data/sample_eve.json` contains the real alert events
captured during Day 4 (Nmap scan, SSH brute force detection, SQL injection
detection) in proper eve.json format, so the dashboard has real data to show
end to end without re-running the lab. Swap in a full `eve.json` export from
NetStrike-Target at any time by re-running the ingest command against it.

## Running it

**Backend**
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m app.ingest data/sample_eve.json
uvicorn app.main:app --reload --port 8000
```

**Frontend** (new terminal)
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — the dashboard shows total alert count, a
severity breakdown, top signatures, source IPs, and a filterable/paginated
alert table.

## API endpoints

- `GET /api/health` — liveness check
- `GET /api/alerts?severity=&src_ip=&signature=&limit=&offset=` — paginated alert list
- `GET /api/stats` — total count, counts by severity / signature / source IP
