import React from 'react';

const formatMetricValue = (value) => (typeof value === 'number' ? value.toLocaleString() : value);

export default function KpiCards({ metrics }) {
  return (
    <section className="adm-panel adm-metrics-strip" aria-label="Platform metrics">
      {metrics.slice(0, 5).map((metric) => (
        <div key={metric.label} className="adm-metric-block">
          <p className="adm-kpi-label">{metric.label}</p>
          <p className="adm-kpi-value">{formatMetricValue(metric.value)}</p>
        </div>
      ))}
    </section>
  );
}
