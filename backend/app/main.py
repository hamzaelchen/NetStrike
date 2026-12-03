"""NetStrike security dashboard API.

Serves Suricata alert data (ingested from eve.json into SQLite) to the
React frontend: a paginated/filterable alert list and aggregate stats.
"""
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from app.database import get_connection, init_db

app = FastAPI(title="NetStrike Security Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/alerts")
def list_alerts(
    severity: Optional[int] = Query(None, description="Filter by Suricata severity (1=high)"),
    src_ip: Optional[str] = Query(None, description="Filter by source IP"),
    signature: Optional[str] = Query(None, description="Substring match on the signature text"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
) -> dict:
    conn = get_connection()
    try:
        where = []
        params: list = []
        if severity is not None:
            where.append("severity = ?")
            params.append(severity)
        if src_ip:
            where.append("src_ip = ?")
            params.append(src_ip)
        if signature:
            where.append("signature LIKE ?")
            params.append(f"%{signature}%")

        clause = f"WHERE {' AND '.join(where)}" if where else ""

        total = conn.execute(
            f"SELECT COUNT(*) AS c FROM alerts {clause}", params
        ).fetchone()["c"]

        rows = conn.execute(
            f"""
            SELECT id, timestamp, src_ip, src_port, dest_ip, dest_port, proto,
                   signature_id, signature, category, severity
            FROM alerts
            {clause}
            ORDER BY timestamp DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()

        return {
            "total": total,
            "limit": limit,
            "offset": offset,
            "alerts": [dict(row) for row in rows],
        }
    finally:
        conn.close()


@app.get("/api/stats")
def stats() -> dict:
    conn = get_connection()
    try:
        total = conn.execute("SELECT COUNT(*) AS c FROM alerts").fetchone()["c"]

        by_severity = conn.execute(
            """
            SELECT severity, COUNT(*) AS count
            FROM alerts
            GROUP BY severity
            ORDER BY severity
            """
        ).fetchall()

        by_signature = conn.execute(
            """
            SELECT signature, COUNT(*) AS count
            FROM alerts
            GROUP BY signature
            ORDER BY count DESC
            LIMIT 10
            """
        ).fetchall()

        by_src_ip = conn.execute(
            """
            SELECT src_ip, COUNT(*) AS count
            FROM alerts
            GROUP BY src_ip
            ORDER BY count DESC
            """
        ).fetchall()

        return {
            "total": total,
            "by_severity": [dict(r) for r in by_severity],
            "by_signature": [dict(r) for r in by_signature],
            "by_src_ip": [dict(r) for r in by_src_ip],
        }
    finally:
        conn.close()
