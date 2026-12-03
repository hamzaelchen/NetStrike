const SEV_COLORS = { 1: "#e5484d", 2: "#f5a623", 3: "#58a6ff" };
const SEV_LABELS = { 1: "Haute", 2: "Moyenne", 3: "Basse" };

export default function StatsPanel({ stats }) {
  if (!stats) return null;

  const maxSevCount = Math.max(1, ...stats.by_severity.map((s) => s.count));
  const maxSigCount = Math.max(1, ...stats.by_signature.map((s) => s.count));

  return (
    <div className="stats-grid">
      <div className="card">
        <h3>Total alertes</h3>
        <div className="kpi">{stats.total}</div>
      </div>

      <div className="card">
        <h3>Par sévérité</h3>
        {stats.by_severity.map((s) => (
          <div className="bar-row" key={s.severity}>
            <span className="bar-label">{SEV_LABELS[s.severity] ?? `Niveau ${s.severity}`}</span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width: `${(s.count / maxSevCount) * 100}%`,
                  background: SEV_COLORS[s.severity] ?? "#888",
                }}
              />
            </div>
            <span className="bar-count">{s.count}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Sources attaquantes</h3>
        {stats.by_src_ip.map((s) => (
          <div className="sig-row" key={s.src_ip}>
            <span>{s.src_ip}</span>
            <span>{s.count}</span>
          </div>
        ))}
      </div>

      <div className="card" style={{ gridColumn: "1 / -1" }}>
        <h3>Top signatures déclenchées</h3>
        {stats.by_signature.map((s) => (
          <div className="bar-row" key={s.signature}>
            <span className="bar-label" style={{ width: 340, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {s.signature}
            </span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: `${(s.count / maxSigCount) * 100}%`, background: "#3fb950" }}
              />
            </div>
            <span className="bar-count">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
