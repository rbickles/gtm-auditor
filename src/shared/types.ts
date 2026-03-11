// ─── Severity / Status ───────────────────────────────────────────────────────

export type IssueSeverity = 'error' | 'warning' | 'info';
export type EventStatus = 'pass' | 'warn' | 'fail' | 'unknown';

// ─── Raw / Validated Events ───────────────────────────────────────────────────

export type DlFormat = 'gtm' | 'gtag' | 'ua' | 'unknown';
export type PushCategory = 'event' | 'config' | 'consent' | 'ecommerce_clear' | 'data';

export interface DataLayerEvent {
  id: string;
  tabId: number;
  timestamp: number;
  url: string;
  rawPayload: Record<string, unknown>;
  eventName: string | null;
  isNullPush: boolean;
  dlFormat: DlFormat;
  pushCategory: PushCategory;
  configTarget?: string; // e.g. "Google Ads", "Google Analytics 4"
  pageType?: string;
}

export interface ValidationIssue {
  id: string;
  eventId: string;
  severity: IssueSeverity;
  code: string;
  message: string;
  recommendation: string;
  field?: string;
}

export interface ValidatedEvent extends DataLayerEvent {
  status: EventStatus;
  issues: ValidationIssue[];
}

// ─── Item Registry ────────────────────────────────────────────────────────────

export interface ItemSnapshot {
  item_id: string;
  item_name: string;
  price: number;
  seenInEvents: string[];
}

// ─── Session ──────────────────────────────────────────────────────────────────

export interface TabSession {
  tabId: number;
  startUrl: string;
  events: ValidatedEvent[];
  itemRegistry: Map<string, ItemSnapshot>;
  nullPushPending: boolean;
  seenEventNames: Set<string>;
  // Maps tag type (e.g. "Google Analytics 4") → ordered list of unique IDs seen
  configTags: Map<string, string[]>;
}

// ─── Validation Schema ────────────────────────────────────────────────────────

export interface FieldSpec {
  required: boolean;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  minValue?: number;
  nonEmpty?: boolean;
  recommendation: string;
}

export interface EcommerceEventSchema {
  eventName: string;
  requiresEcommerce: true;
  fields: Record<string, FieldSpec>;
  itemFields: Record<string, FieldSpec>;
}

export interface EngagementEventSchema {
  eventName: string;
  requiresEcommerce: false;
  fields: Record<string, FieldSpec>;
}

export type EventSchema = EcommerceEventSchema | EngagementEventSchema;

// ─── Report ───────────────────────────────────────────────────────────────────

export interface AuditSummary {
  domain: string;
  auditDate: string;
  totalEvents: number;
  passCount: number;
  warnCount: number;
  failCount: number;
  unknownCount: number;
  passRate: number;
  totalIssues: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  eventsDetected: string[];
  eventsMissing: string[];
  detectedTags: Array<{ type: string; ids: string[]; hasDuplicate: boolean }>;
  sGtmUrls: string[];
}
