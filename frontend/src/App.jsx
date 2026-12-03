import { useEffect, useState, useCallback } from "react";
import StatsPanel from "./components/StatsPanel.jsx";
import AlertsTable from "./components/AlertsTable.jsx";
import { fetchStats, fetchAlerts } from "./api.js";

const LIMIT = 10;

export default function App() {
  const [stats, setStats] = useState(null);
  const [alertsData, setAlertsData] = useState(null);
  const [severity, setSeverity] = useState("");
  const [signature, setSignature] = useState("");
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState(null);

  const loadStats = useCallback(() => {
    fetchStats().then(setStats).catch((e) => setError(e.message));
  }, []);

  const loadAlerts = useCallback(() => {
    fetchAlerts({ severity: severity || undefined, signature: signature || undefined, limit: LIMIT, offset })
      .then(setAlertsData)
      .catch((e) => setError(e.message));
  }, [severity, signature, offset]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadAlerts(); }, [loadAlerts]);

  useEffect(() => { setOffset(0); }, [severity, signature]);

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>NetStrike — Security Dashboard</h1>
          <div className="subtitle">Alertes Suricata — NetStrike-Target</div>
        </div>
      </header>

      {error && (
        <div className="error">
          Impossible de contacter l'API ({error}). Vérifie que le backend
          tourne sur http://127.0.0.1:8000 (uvicorn app.main:app --reload --port 8000).
        </div>
      )}

      <StatsPanel stats={stats} />

      <div className="filters">
        <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="">Toutes sévérités</option>
          <option value="1">Haute (1)</option>
          <option value="2">Moyenne (2)</option>
          <option value="3">Basse (3)</option>
        </select>
        <input
          type="text"
          placeholder="Filtrer par signature..."
          value={signature}
          onChange={(e) => setSignature(e.target.value)}
        />
      </div>

      {alertsData && (
        <AlertsTable
          alerts={alertsData.alerts}
          total={alertsData.total}
          limit={LIMIT}
          offset={offset}
          onPageChange={setOffset}
        />
      )}
    </div>
  );
}
