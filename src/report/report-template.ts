import type { AuditSummary, ValidatedEvent } from '@/shared/types';

function esc(s: unknown): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function statusColor(status: string): string {
  const map: Record<string, string> = {
    pass: '#22c55e',
    warn: '#f59e0b',
    fail: '#ef4444',
    unknown: '#6b7280',
  };
  return map[status] ?? '#6b7280';
}

function severityColor(severity: string): string {
  const map: Record<string, string> = {
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#60a5fa',
  };
  return map[severity] ?? '#6b7280';
}

function statusBadge(status: string): string {
  const labels: Record<string, string> = {
    pass: '✓ Pass',
    warn: '⚠ Warn',
    fail: '✕ Fail',
    unknown: '? Unknown',
  };
  const color = statusColor(status);
  return `<span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;background:${color}22;color:${color};border:1px solid ${color}66">${labels[status] ?? status}</span>`;
}

function severityBadge(severity: string): string {
  const labels: Record<string, string> = {
    error: 'Error',
    warning: 'Warning',
    info: 'Info',
  };
  const color = severityColor(severity);
  return `<span style="display:inline-block;padding:2px 6px;border-radius:4px;font-size:11px;font-weight:600;background:${color}22;color:${color};border:1px solid ${color}66">${labels[severity] ?? severity}</span>`;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function buildReportHtml(
  summary: AuditSummary,
  events: ValidatedEvent[],
  logEvents: ValidatedEvent[]
): string {
  // Recalculate pass rate from the deduplicated event log (matches what the event log shows)
  const auditableLog = logEvents.filter((e) => e.eventName && !e.isNullPush && e.pushCategory !== 'config' && e.pushCategory !== 'consent');
  const logPassCount = auditableLog.filter((e) => e.status === 'pass').length;
  const passRate = auditableLog.length > 0 ? Math.round((logPassCount / auditableLog.length) * 100) : 0;

  // event log and payloads use the deduplicated logEvents list
  const rowBg: Record<string, string> = {
    pass: 'rgba(34,197,94,0.12)',
    warn: 'rgba(245,158,11,0.15)',
    fail: 'rgba(239,68,68,0.15)',
    unknown: 'transparent',
  };

  const eventRows = logEvents
    .map(
      (e, idx) => `
      <tr style="background:${rowBg[e.status] ?? 'transparent'}">
        <td style="color:#6b7280">${idx + 1}</td>
        <td style="color:#6b7280;font-size:11px">${formatTime(e.timestamp)}</td>
        <td style="color:${e.pushCategory === 'config' ? '#2dd4bf' : e.pushCategory === 'consent' ? '#34d399' : e.eventName ? '#c4b5fd' : '#6b7280'};font-weight:600">
          ${esc(e.pushCategory === 'config' ? (e.configTarget ?? 'Tag Config') : e.pushCategory === 'consent' ? 'User Consent' : e.eventName ?? '(no event)')}
        </td>
        <td>${statusBadge(e.status)}</td>
        <td style="font-size:11px;color:#6b7280">${esc(new URL(e.url).pathname)}</td>
        <td style="color:#f87171">${e.issues.filter((i) => i.severity === 'error').length || ''}</td>
        <td style="color:#fbbf24">${e.issues.filter((i) => i.severity === 'warning').length || ''}</td>
      </tr>`
    )
    .join('');

  const payloadDetails = [...logEvents]
    .sort((a, b) => {
      const labelA = a.pushCategory === 'config' ? (a.configTarget ?? '') : a.pushCategory === 'consent' ? 'User Consent' : (a.eventName ?? '');
      const labelB = b.pushCategory === 'config' ? (b.configTarget ?? '') : b.pushCategory === 'consent' ? 'User Consent' : (b.eventName ?? '');
      return labelA.localeCompare(labelB);
    })
    .map(
      (e) => `
      <details style="margin-bottom:8px">
        <summary style="cursor:pointer;padding:6px 8px;background:#1f2937;border-radius:4px;font-size:12px;color:#c4b5fd;font-weight:600">
          ${esc(e.pushCategory === 'config' ? (e.configTarget ?? 'Tag Config') : e.pushCategory === 'consent' ? 'User Consent' : e.eventName ?? 'event')} — ${formatTime(e.timestamp)} — ${statusBadge(e.status)}
        </summary>
        <pre style="margin:4px 0 0;padding:10px;background:#111827;border-radius:4px;font-size:11px;overflow-x:auto;color:#d1fae5;white-space:pre-wrap">${esc(JSON.stringify(e.rawPayload, null, 2))}</pre>
      </details>`
    )
    .join('');

  // Deduplicated recommendations
  const recMap = new Map<
    string,
    { severity: string; recommendation: string; count: number; events: string[] }
  >();
  for (const event of events) {
    for (const issue of event.issues) {
      const existing = recMap.get(issue.code);
      if (existing) {
        existing.count++;
        if (event.eventName && !existing.events.includes(event.eventName)) {
          existing.events.push(event.eventName);
        }
      } else {
        recMap.set(issue.code, {
          severity: issue.severity,
          recommendation: issue.recommendation,
          count: 1,
          events: event.eventName ? [event.eventName] : [],
        });
      }
    }
  }
  const recRows = [...recMap.entries()]
    .sort((a, b) => {
      const order: Record<string, number> = { error: 0, warning: 1, info: 2 };
      return (order[a[1].severity] ?? 3) - (order[b[1].severity] ?? 3);
    })
    .map(
      ([code, rec], idx) => `
      <div style="border-left:3px solid ${severityColor(rec.severity)};padding:10px 14px;background:#111827;margin-bottom:8px;border-radius:0 4px 4px 0">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          ${severityBadge(rec.severity)}
          <span style="font-size:12px;font-weight:600;color:#e5e7eb">#${idx + 1} — ${esc(code.replace(/_/g, ' '))}</span>
          ${rec.events.map((n) => `<span style="font-size:11px;background:#374151;color:#c4b5fd;padding:2px 6px;border-radius:3px;font-family:monospace">${esc(n)}</span>`).join('')}
          ${rec.count > 1 ? `<span style="font-size:11px;color:#6b7280">(${rec.count} occurrences)</span>` : ''}
        </div>
        <div style="font-size:12px;color:#93c5fd;line-height:1.5">${esc(rec.recommendation)}</div>
      </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GTM / GA4 Audit Report — ${esc(summary.domain)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0f172a; color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 13px; padding: 32px; }
    h1 { font-size: 22px; font-weight: 700; color: #f8fafc; margin-bottom: 4px; }
    h2 { font-size: 15px; font-weight: 600; color: #94a3b8; margin: 28px 0 12px; border-bottom: 1px solid #1e293b; padding-bottom: 8px; }
    h3 { font-size: 13px; font-weight: 600; color: #94a3b8; margin: 20px 0 8px; }
    .meta { color: #64748b; font-size: 12px; margin-bottom: 24px; }
    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-bottom: 4px; }
    .stat-card { background: #1e293b; border-radius: 8px; padding: 14px 16px; }
    .stat-label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
    .stat-value { font-size: 24px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; padding: 8px 10px; background: #1e293b; color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
    td { padding: 8px 10px; border-bottom: 1px solid #1e293b; vertical-align: top; }
    tr:hover td { background: #1e293b44; }
    .tag-list { display: flex; flex-wrap: wrap; gap: 4px; }
    .tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-family: monospace; }
    .tag-detected { background: #14532d44; color: #86efac; border: 1px solid #16a34a44; }
    .tag-missing { background: #7f1d1d44; color: #fca5a5; border: 1px solid #dc262644; }
    details summary::-webkit-details-marker { display: none; }
    a { color: #60a5fa; }

    @media print {
      @page { margin: 1.5cm 1.8cm; size: A4; }
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { background: #fff; color: #111; font-size: 11px; padding: 0; }
      h1 { font-size: 20px; color: #111; }
      h2 { font-size: 13px; color: #374151; border-bottom-color: #d1d5db; margin: 20px 0 10px; }
      h3 { font-size: 11px; color: #374151; }
      .meta { color: #6b7280; }
      .stat-card { background: #f3f4f6 !important; border: 1px solid #e5e7eb; }
      .stat-label { color: #6b7280; }
      .stat-value { font-size: 20px; }
      th { background: #f3f4f6 !important; color: #374151; }
      td { border-bottom-color: #e5e7eb; color: #111; }
      tr:hover td { background: none; }
      pre { background: #f9fafb !important; color: #111 !important; border: 1px solid #e5e7eb; font-size: 9px; }
      .tag-detected { background: #dcfce7 !important; color: #15803d !important; border-color: #86efac !important; }
      .tag-missing { background: #fee2e2 !important; color: #b91c1c !important; border-color: #fca5a5 !important; }
      details { display: block; }
      details > summary { background: #f3f4f6 !important; color: #374151 !important; }
      details > pre { display: block !important; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
      h2 { page-break-after: avoid; }
    }
  </style>
  <script>
    window.addEventListener('load', function () {
      document.querySelectorAll('details').forEach(function (d) { d.open = true; });
      setTimeout(function () {
        window.print();
        window.addEventListener('afterprint', function () { window.close(); });
      }, 300);
    });
  </script>
</head>
<body>

  <h1>GTM / GA4 Audit Report</h1>
  <div class="meta">
    <strong>${esc(summary.domain)}</strong> &nbsp;·&nbsp; ${esc(summary.auditDate)}
  </div>

  <div style="margin-bottom:20px;padding:12px 16px;background:${summary.sGtmUrls.length > 0 ? 'rgba(99,102,241,0.12)' : 'rgba(30,41,59,0.6)'};border:1px solid ${summary.sGtmUrls.length > 0 ? 'rgba(99,102,241,0.35)' : '#334155'};border-radius:8px;display:flex;align-items:flex-start;gap:10px">
    <span style="font-size:15px;flex-shrink:0">${summary.sGtmUrls.length > 0 ? '&#x2705;' : '&#x274C;'}</span>
    <div>
      <div style="font-size:13px;font-weight:700;color:${summary.sGtmUrls.length > 0 ? '#a5b4fc' : '#94a3b8'};margin-bottom:4px">Server-Side GTM: ${summary.sGtmUrls.length > 0 ? 'Detected' : 'Not Detected'}</div>
      <div style="font-size:12px;color:${summary.sGtmUrls.length > 0 ? '#c7d2fe' : '#64748b'};line-height:1.5">${summary.sGtmUrls.length > 0
        ? 'Server-side tagging is active. Data collection is proxied through a custom server endpoint, which can improve data quality, bypass ad blockers, and enable server-side enrichment.'
        : 'Data collection appears to be going directly to vendor servers. Consider server-side tagging to improve data quality and reduce client-side load.'}</div>
      ${summary.sGtmUrls.length > 0 ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${summary.sGtmUrls.map((url) => `<code style="font-size:11px;background:rgba(99,102,241,0.2);color:#c7d2fe;padding:2px 8px;border-radius:4px">${esc(url)}</code>`).join('')}</div>` : ''}
    </div>
  </div>

  <h2>Summary</h2>
  <div class="summary-grid">
    <div class="stat-card">
      <div class="stat-label">Pass Rate</div>
      <div class="stat-value" style="color:${passRate >= 80 ? '#22c55e' : passRate >= 50 ? '#f59e0b' : '#ef4444'}">${passRate}%</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Errors</div>
      <div class="stat-value" style="color:#ef4444">${summary.errorCount}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Warnings</div>
      <div class="stat-value" style="color:#f59e0b">${summary.warningCount}</div>
    </div>
    <div class="stat-card" style="background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3)">
      <div class="stat-label">Pass</div>
      <div class="stat-value" style="color:#22c55e">${summary.passCount}</div>
    </div>
    <div class="stat-card" style="background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3)">
      <div class="stat-label">Warn</div>
      <div class="stat-value" style="color:#f59e0b">${summary.warnCount}</div>
    </div>
    <div class="stat-card" style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.3)">
      <div class="stat-label">Fail</div>
      <div class="stat-value" style="color:#ef4444">${summary.failCount}</div>
    </div>
  </div>

  <h2>Tracking Tags Detected</h2>
  ${summary.detectedTags.length === 0
    ? '<p style="color:#64748b;font-size:12px">No tag config calls detected.</p>'
    : `<table>
        <thead>
          <tr>
            <th>Tag Type</th>
            <th>ID(s)</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${summary.detectedTags.map((tag) => `
          <tr>
            <td style="font-weight:600;color:#e2e8f0">${esc(tag.type)}</td>
            <td style="font-family:monospace;font-size:11px">
              ${tag.ids.map((id) => `<span style="display:inline-block;background:#1e293b;padding:2px 6px;border-radius:3px;margin:1px 2px">${esc(id)}</span>`).join('')}
            </td>
            <td>
              ${tag.hasDuplicate
                ? `<span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;background:#f59e0b22;color:#f59e0b;border:1px solid #f59e0b66">⚠ Multiple IDs</span>`
                : `<span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;background:#22c55e22;color:#22c55e;border:1px solid #22c55e66">✓ Single ID</span>`}
            </td>
          </tr>`).join('')}
        </tbody>
      </table>`}

  <h3>Events Detected</h3>
  <div class="tag-list">
    ${summary.eventsDetected.length > 0
      ? [...summary.eventsDetected].sort().map((n) => `<span class="tag tag-detected">${esc(n)}</span>`).join('')
      : '<span style="color:#64748b;font-size:12px">None detected</span>'}
  </div>

  <h3>Events Not Detected (in this session)</h3>
  <div class="tag-list">
    ${[...summary.eventsMissing].sort().map((n) => `<span class="tag tag-missing">${esc(n)}</span>`).join('')}
  </div>

  <h2>Issues &amp; Recommendations</h2>
  ${recRows || '<p style="color:#64748b;font-size:12px">No issues found.</p>'}

  <h2>Event Log</h2>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Time</th>
        <th>Event</th>
        <th>Status</th>
        <th>URL Path</th>
        <th style="color:#ef4444">Err</th>
        <th style="color:#f59e0b">Warn</th>
      </tr>
    </thead>
    <tbody>${eventRows}</tbody>
  </table>

  <h2>Raw Payloads</h2>
  ${payloadDetails}

  <p style="color:#374151;font-size:11px;margin-top:32px;border-top:1px solid #1e293b;padding-top:12px">
    Generated by GTM / GA4 Auditor Chrome Extension · ${esc(summary.auditDate)}
  </p>

</body>
</html>`;
}
