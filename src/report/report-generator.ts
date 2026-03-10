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
