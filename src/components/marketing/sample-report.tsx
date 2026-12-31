import { Check, ShieldAlert } from 'lucide-react';

export function SampleReport({ detailed = false }: { detailed?: boolean }) {
  const observations = detailed
    ? [['Network attempts', '0 blocked'], ['Files written', '12'], ['Processes started', '4'], ['System calls', '1,284']]
    : [['Network attempts', '0 blocked'], ['Files written', '12'], ['Processes started', '4']];

  return (
    <section aria-label="Sample security report" className="rounded-admin-panel border border-admin-border bg-admin-surface p-6 text-admin-text">
      <div className="flex items-start justify-between gap-4 border-b border-admin-border pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-admin-text-muted">Sample report</p>
          <h2 className="mt-2 text-lg font-semibold">Desktop client</h2>
          <p className="mt-1 text-sm text-admin-text-secondary">Version 2.4.1</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-admin-control bg-admin-success-bg px-2 py-1 text-xs font-medium text-admin-success"><Check size={14} aria-hidden="true" /> Safe</span>
      </div>
      <dl className="grid gap-4 py-5 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-admin-text-muted">Risk score</dt><dd className="mt-1 font-semibold tabular-nums">0.08</dd></div>
        <div><dt className="text-xs text-admin-text-muted">SHA-256</dt><dd className="mt-1 truncate font-mono text-xs" title="4f6d20c3a2b1e8f9d7c6b5a493827161">4f6d20c3...3827161</dd></div>
      </dl>
      <div className="border-t border-admin-border pt-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium"><ShieldAlert size={16} className="text-admin-primary" aria-hidden="true" /> Observed behavior</div>
        <ul className="divide-y divide-admin-border text-sm">
          {observations.map(([label, value]) => <li key={label} className="flex justify-between gap-4 py-2"><span className="text-admin-text-secondary">{label}</span><span className="tabular-nums text-admin-text">{value}</span></li>)}
        </ul>
      </div>
    </section>
  );
}
