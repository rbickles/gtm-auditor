import type { AuditSummary, ValidatedEvent } from '@/shared/types';
import { getDomain } from '@/shared/utils';
import { ALL_AUDITABLE_EVENTS } from '@/shared/constants';
import { buildReportHtml } from './report-template';

export function generateReport(
  events: ValidatedEvent[],
  currentUrl: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  expectedEvents: string[] = ALL_AUDITABLE_EVENTS
): string {
  const domain = getDomain(currentUrl) || 'Unknown Domain';

  const auditable = events.filter((e) => e.eventName && !e.isNullPush);
  const passCount = auditable.filter((e) => e.status === 'pass').length;
  const warnCount = auditable.filter((e) => e.status === 'warn').length;
  const failCount = auditable.filter((e) => e.status === 'fail').length;
  const unknownCount = auditable.filter((e) => e.status === 'unknown').length;
  const passRate =
    auditable.length > 0
      ? Math.round((passCount / auditable.length) * 100)
      : 0;

  const allIssues = events.flatMap((e) => e.issues);
  const errorCount = allIssues.filter((i) => i.severity === 'error').length;
  const warningCount = allIssues.filter((i) => i.severity === 'warning').length;
  const infoCount = allIssues.filter((i) => i.severity === 'info').length;

  const detectedNames = new Set(
    events.map((e) => e.eventName).filter(Boolean) as string[]
  );
  const eventsDetected = expectedEvents.filter((n) => detectedNames.has(n));
  const eventsMissing = expectedEvents.filter((n) => !detectedNames.has(n));

  // Build tracking tag inventory from config events
  const tagMap = new Map<string, Set<string>>();
  for (const event of events) {
    if (
      event.pushCategory === 'config' &&
      event.configTarget &&
      typeof event.rawPayload['1'] === 'string'
    ) {
      const tagId = event.rawPayload['1'] as string;
      const ids = tagMap.get(event.configTarget) ?? new Set<string>();
      ids.add(tagId);
      tagMap.set(event.configTarget, ids);
    }
  }
  const detectedTags = [...tagMap.entries()].map(([type, ids]) => ({
    type,
    ids: [...ids],
    hasDuplicate: ids.size > 1,
  }));

  // Detect server-side GTM:
  // 1. From content-script script-tag scan (stored as metadata events)
  const sGtmContainerUrls = events
    .filter((e) => e.eventName === '__sgtm_container__')
    .map((e) => String(e.rawPayload.__sgtm_container_url__ ?? ''))
    .filter(Boolean);
  // 2. From transport_url / server_container_url in config event payloads
  const googleDomains = ['google-analytics.com', 'googletagmanager.com', 'doubleclick.net', 'google.com'];
  const isGoogleDomain = (url: string) => {
    try { return googleDomains.some((d) => new URL(url).hostname.endsWith(d)); } catch { return false; }
  };
  const transportUrls: string[] = [];
  for (const event of events) {
    if (event.pushCategory === 'config' && event.rawPayload['2'] && typeof event.rawPayload['2'] === 'object') {
      const params = event.rawPayload['2'] as Record<string, unknown>;
      for (const key of ['transport_url', 'server_container_url']) {
        const val = params[key];
        if (typeof val === 'string' && !isGoogleDomain(val)) {
          transportUrls.push(val);
        }
      }
    }
  }
  const sGtmUrls = [...new Set([...sGtmContainerUrls, ...transportUrls])];

  // Detect third-party marketing pixels from script-scan metadata events
  const pixelMap = new Map<string, string>();
  for (const event of events) {
    if (event.eventName === '__pixel__' && typeof event.rawPayload.__pixel_name__ === 'string') {
      pixelMap.set(
        event.rawPayload.__pixel_name__ as string,
        event.rawPayload.__pixel_src__ as string
      );
    }
  }
  for (const [name, src] of pixelMap.entries()) {
    detectedTags.push({ type: name, ids: [src], hasDuplicate: false });
  }

  const summary: AuditSummary = {
    domain,
    auditDate: new Date().toLocaleString(),
    totalEvents: events.length,
    passCount,
    warnCount,
    failCount,
    unknownCount,
    passRate,
    totalIssues: allIssues.length,
    errorCount,
    warningCount,
    infoCount,
    eventsDetected,
    eventsMissing,
    detectedTags,
    sGtmUrls,
  };

  // Deduplicated event log: one per (eventName+status) for events, one per unique tag ID for config, one for consent
  const seenLogKeys = new Set<string>();
  const logEvents: ValidatedEvent[] = [];
  for (const event of events) {
    if (event.pushCategory === 'ecommerce_clear' || event.pushCategory === 'data') continue;
    let key: string;
    if (event.pushCategory === 'config') {
      key = `config|${event.configTarget ?? ''}|${String(event.rawPayload['1'] ?? '')}`;
    } else if (event.pushCategory === 'consent') {
      key = 'consent';
    } else {
      key = `event|${event.eventName ?? ''}|${event.status}`;
    }
    if (!seenLogKeys.has(key)) {
      seenLogKeys.add(key);
      logEvents.push(event);
    }
  }

  return buildReportHtml(summary, events, logEvents);
}
