import sqlite3
"""Import Suricata eve.json alert events into the SQLite database.

Usage:
    python -m app.ingest data/sample_eve.json
    python -m app.ingest /path/to/real/eve.json
"""
import json
import sys
from pathlib import Path

from app.database import get_connection, init_db


def ingest_file(path: str) -> tuple[int, int]:
    """Parse a Suricata eve.json file (one JSON object per line) and insert
    every 'alert' event into the alerts table. Returns (inserted, skipped)."""
    init_db()
    conn = get_connection()
    inserted = 0
    skipped = 0
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    event = json.loads(line)
                except json.JSONDecodeError:
                    skipped += 1
                    continue

                if event.get("event_type") != "alert":
                    continue

                alert = event.get("alert", {})
                try:
                    cur = conn.execute(
                        """
                        INSERT OR IGNORE INTO alerts
                        (timestamp, src_ip, src_port, dest_ip, dest_port, proto,
                         signature_id, signature, category, severity)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            event.get("timestamp"),
                            event.get("src_ip"),
                            event.get("src_port"),
                            event.get("dest_ip"),
                            event.get("dest_port"),
                            event.get("proto"),
                            alert.get("signature_id"),
                            alert.get("signature"),
                            alert.get("category"),
                            alert.get("severity"),
                        ),
                    )
                    if cur.rowcount:
                        inserted += 1
                except sqlite3.Error:
                    skipped += 1
        conn.commit()
    finally:
        conn.close()
    return inserted, skipped


if __name__ == "__main__":

    if len(sys.argv) != 2:
        print("Usage: python -m app.ingest <path-to-eve.json>")
        sys.exit(1)

    target = sys.argv[1]
    if not Path(target).exists():
        print(f"File not found: {target}")
        sys.exit(1)

    ins, skip = ingest_file(target)
    print(f"Ingested {ins} alert(s), skipped {skip} malformed/non-alert line(s).")
