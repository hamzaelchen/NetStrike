function formatTime(ts) {
  try {
    return new Date(ts).toLocaleString("fr-FR");
  } catch {
    return ts;
  }
}

export default function AlertsTable({ alerts, total, limit, offset, onPageChange }) {
  if (!alerts) return null;

  if (alerts.length === 0) {
    return <div className="empty">Aucune alerte ne correspond à ces filtres.</div>;
  }

  const page = Math.floor(offset / limit) + 1;
  const pageCount = Math.max(1, Math.ceil(total / limit));

  return (
    <>
      <table>
        <thead>
          <tr>
            <th>Horodatage</th>
            <th>Sévérité</th>
            <th>Signature</th>
            <th>Source</th>
            <th>Destination</th>
            <th>Proto</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((a) => (
            <tr key={a.id}>
              <td>{formatTime(a.timestamp)}</td>
              <td>
                <span className={`sev-badge sev-${a.severity}`}>{a.severity}</span>
              </td>
              <td>{a.signature}</td>
              <td>{a.src_ip}:{a.src_port}</td>
              <td>{a.dest_ip}:{a.dest_port}</td>
              <td>{a.proto}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pagination">
        <span>Page {page} / {pageCount} — {total} alertes</span>
        <button disabled={offset === 0} onClick={() => onPageChange(Math.max(0, offset - limit))}>
          Précédent
        </button>
        <button disabled={offset + limit >= total} onClick={() => onPageChange(offset + limit)}>
          Suivant
        </button>
      </div>
    </>
  );
}
