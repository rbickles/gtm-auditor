import type { EventStatus, IssueSeverity, ValidationIssue } from './types';

// ─── Status derivation ────────────────────────────────────────────────────────

export function deriveStatus(issues: ValidationIssue[]): EventStatus {
  if (issues.some((i) => i.severity === 'error')) return 'fail';
  if (issues.some((i) => i.severity === 'warning')) return 'warn';
  if (issues.length === 0) return 'pass';
  return 'pass'; // info-only issues still pass
}

// ─── Deep path accessor ───────────────────────────────────────────────────────

// Safely access nested properties: getPath(obj, 'ecommerce.items')
export function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc !== null && acc !== undefined && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

// ─── Type checking ────────────────────────────────────────────────────────────

export function isNumber(val: unknown): val is number {
  return typeof val === 'number' && !Number.isNaN(val);
}

export function isString(val: unknown): val is string {
  return typeof val === 'string';
}

export function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

export function isArray(val: unknown): val is unknown[] {
  return Array.isArray(val);
}

// ─── Timestamp formatting ─────────────────────────────────────────────────────

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

// ─── URL path extraction ──────────────────────────────────────────────────────

export function getUrlPath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

// ─── Severity ordering ────────────────────────────────────────────────────────

export const SEVERITY_ORDER: Record<IssueSeverity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};

export function sortBySeverity(issues: ValidationIssue[]): ValidationIssue[] {
  return [...issues].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );
}

// ─── JSON pretty printer ──────────────────────────────────────────────────────

export function prettyJson(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}

// ─── Null ecommerce push detection ───────────────────────────────────────────

export function isNullEcommercePush(payload: Record<string, unknown>): boolean {
  // A null ecommerce push has ecommerce: null and no event name in any known format
  const hasEventName =
    typeof payload.event === 'string' ||
    (payload['0'] === 'event' && typeof payload['1'] === 'string');
  return payload.ecommerce === null && !hasEventName;
}
