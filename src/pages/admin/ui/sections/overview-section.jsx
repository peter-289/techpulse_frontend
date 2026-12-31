import KpiCards from '../kpi-cards';
import { toDate } from '../admin-utils';

export default function OverviewSection({ metrics, logs, health }) {
  const unresolvedAlerts = metrics.find((metric) => metric.label === 'Unresolved Alerts');
  const attentionCount = Number(unresolvedAlerts?.value || 0);
  return (
    <main className="adm-grid">
      <KpiCards metrics={metrics} />
      <article className="adm-panel">
        <h2>Needs attention</h2>
        {attentionCount > 0 ? (
          <p className="adm-empty-copy">{attentionCount.toLocaleString()} unresolved alert{attentionCount === 1 ? '' : 's'} need review.</p>
        ) : (
          <p className="adm-empty-copy">Nothing needs attention.</p>
        )}
      </article>
      <article className="adm-panel adm-wide">
        <h2>System health</h2>
        <div className="adm-list adm-health-grid">
          {Object.entries(health || {}).map(([name, value]) => <div key={name}><strong>{name}</strong><span>{value?.status || 'Unavailable'}</span></div>)}
        </div>
      </article>
      <article className="adm-panel">
        <h2>Recent activity</h2>
        <ul className="adm-list">
          {logs.length ? logs.slice(0, 4).map((log) => <li key={`feed-${log.id}`}><span>{log.type}</span><time>{toDate(log.time)}</time></li>) : <li>Activity will appear here when it is recorded.</li>}
        </ul>
      </article>
    </main>
  );
}
