type Health = Record<string, { status?: string }>;
export default function HealthSection({ health }: { health?: Health }) {
  const entries = Object.entries(health ?? {});
  return <section className="adm-grid"><div className="adm-panel adm-wide"><p className="adm-eyebrow">Operations</p><h2>System health</h2><p>Current dependency status reported by the admin API. Unavailable services are not presented as healthy.</p></div>{entries.length ? entries.map(([name, item]) => { const status = item.status ?? 'Unavailable'; const itemTone = status === 'healthy' || status === 'configured' ? 'success' : status === 'unsupported' ? 'info' : 'warning'; return <article key={name} className="adm-panel"><p className="adm-kpi-label">{name.replace(/_/g, ' ')}</p><p className={`adm-pill ${itemTone}`}>{status}</p></article>; }) : <p className="adm-panel">Health information is unavailable.</p>}</section>;
}
