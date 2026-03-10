import { v4 as uuidv4 } from 'uuid';
import type {
  DataLayerEvent,
  EcommerceEventSchema,
  EngagementEventSchema,
  FieldSpec,
  ValidationIssue,
} from '@/shared/types';
import { ISSUE_CODES } from '@/shared/constants';
import { getPath, isArray, isNonEmptyString, isNumber } from '@/shared/utils';
import { ECOMMERCE_SCHEMAS } from '../schemas/ecommerce-events';
import { ENGAGEMENT_SCHEMAS } from '../schemas/engagement-events';

// ─── Field validation helpers ─────────────────────────────────────────────────

function checkField(
  eventId: string,
  payload: Record<string, unknown>,
  fieldPath: string,
  spec: FieldSpec,
  context: string = ''
): ValidationIssue | null {
  const value = getPath(payload, fieldPath);
  const label = context ? `${context}.${fieldPath.split('.').pop()}` : fieldPath;

  if (value === undefined || value === null) {
    if (!spec.required) return null;
    return {
      id: uuidv4(),
      eventId,
      severity: 'error',
      code: ISSUE_CODES.MISSING_REQUIRED_FIELD,
      field: label,
      message: `Missing required field: ${label}`,
      recommendation: spec.recommendation,
    };
  }

  // Type check — detect common coercion mistake (price as string)
  if (spec.type === 'number' && typeof value === 'string') {
    const parsed = parseFloat(value);
    if (!isNaN(parsed)) {
      return {
        id: uuidv4(),
        eventId,
        severity: 'error',
        code: ISSUE_CODES.WRONG_TYPE,
        field: label,
        message: `${label} is a string ("${value}") but must be a number (${parsed})`,
        recommendation: spec.recommendation,
      };
    }
  }

  if (spec.type === 'number' && !isNumber(value)) {
    return {
      id: uuidv4(),
      eventId,
      severity: 'error',
      code: ISSUE_CODES.WRONG_TYPE,
      field: label,
      message: `${label} must be a number, got ${typeof value}`,
      recommendation: spec.recommendation,
    };
  }

  if (spec.type === 'string' && !isNonEmptyString(value)) {
    return {
      id: uuidv4(),
      eventId,
      severity: spec.required ? 'error' : 'warning',
      code: ISSUE_CODES.WRONG_TYPE,
      field: label,
      message: `${label} must be a non-empty string`,
      recommendation: spec.recommendation,
    };
  }

  if (spec.type === 'array' && !isArray(value)) {
    return {
      id: uuidv4(),
      eventId,
      severity: 'error',
      code: ISSUE_CODES.WRONG_TYPE,
      field: label,
      message: `${label} must be an array`,
      recommendation: spec.recommendation,
    };
  }

  if (spec.nonEmpty && isArray(value) && value.length === 0) {
    return {
      id: uuidv4(),
      eventId,
      severity: 'error',
      code: ISSUE_CODES.EMPTY_ITEMS,
      field: label,
      message: `${label} must not be empty`,
      recommendation: spec.recommendation,
    };
  }

  if (spec.minValue !== undefined && isNumber(value) && value < spec.minValue) {
    return {
      id: uuidv4(),
      eventId,
      severity: spec.minValue === 0 ? 'warning' : 'error',
      code: ISSUE_CODES.INVALID_VALUE,
      field: label,
      message: `${label} is ${value}, expected >= ${spec.minValue}`,
      recommendation: spec.recommendation,
    };
  }

  return null;
}

// ─── Ecommerce event validation ───────────────────────────────────────────────

function validateEcommerceEvent(
  event: DataLayerEvent,
  schema: EcommerceEventSchema
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const payload = event.rawPayload;

  // Check for ecommerce object presence
  if (!payload.ecommerce || typeof payload.ecommerce !== 'object') {
    issues.push({
      id: uuidv4(),
      eventId: event.id,
      severity: 'error',
      code: ISSUE_CODES.MISSING_ECOMMERCE,
      field: 'ecommerce',
      message: `${event.eventName} is missing the ecommerce object`,
      recommendation:
        'Wrap all ecommerce data inside an "ecommerce" object. Always push { ecommerce: null } first to clear previous data.',
    });
    return issues; // Can't validate further without ecommerce
  }

  // Validate top-level ecommerce fields
  for (const [fieldPath, spec] of Object.entries(schema.fields)) {
    const issue = checkField(event.id, payload, fieldPath, spec);
    if (issue) issues.push(issue);
  }

  // Validate items array
  const ecommerce = payload.ecommerce as Record<string, unknown>;
  const items = ecommerce.items;

  if (!isArray(items)) return issues;

  items.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const itemObj = item as Record<string, unknown>;
    const itemContext = `ecommerce.items[${idx}]`;

    for (const [field, spec] of Object.entries(schema.itemFields)) {
      const value = itemObj[field];
      const label = `${itemContext}.${field}`;

      if (value === undefined || value === null) {
        if (spec.required) {
          issues.push({
            id: uuidv4(),
            eventId: event.id,
            severity: 'error',
            code: ISSUE_CODES.MISSING_REQUIRED_FIELD,
            field: label,
            message: `items[${idx}] is missing required field: ${field}`,
            recommendation: spec.recommendation,
          });
        } else {
          issues.push({
            id: uuidv4(),
            eventId: event.id,
            severity: 'info',
            code: ISSUE_CODES.MISSING_RECOMMENDED_FIELD,
            field: label,
            message: `items[${idx}] is missing recommended field: ${field}`,
            recommendation: spec.recommendation,
          });
        }
        continue;
      }

      // Type checks on item fields
      if (spec.type === 'number' && typeof value === 'string') {
        const parsed = parseFloat(value as string);
        if (!isNaN(parsed)) {
          issues.push({
            id: uuidv4(),
            eventId: event.id,
            severity: 'error',
            code: ISSUE_CODES.WRONG_TYPE,
            field: label,
            message: `items[${idx}].${field} is a string ("${value}") but must be a number`,
            recommendation: spec.recommendation,
          });
        }
      } else if (spec.type === 'number' && !isNumber(value)) {
        issues.push({
          id: uuidv4(),
          eventId: event.id,
          severity: 'error',
          code: ISSUE_CODES.WRONG_TYPE,
          field: label,
          message: `items[${idx}].${field} must be a number, got ${typeof value}`,
          recommendation: spec.recommendation,
        });
      }

      if (
        spec.minValue !== undefined &&
        isNumber(value) &&
        value < spec.minValue
      ) {
        issues.push({
          id: uuidv4(),
          eventId: event.id,
          severity: 'warning',
          code: ISSUE_CODES.INVALID_VALUE,
          field: label,
          message: `items[${idx}].${field} is ${value}, expected >= ${spec.minValue}`,
          recommendation: spec.recommendation,
        });
      }
    }
  });

  return issues;
}

// ─── Engagement event validation ──────────────────────────────────────────────

function validateEngagementEvent(
  event: DataLayerEvent,
  schema: EngagementEventSchema
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const payload = event.rawPayload;

  for (const [fieldPath, spec] of Object.entries(schema.fields)) {
    const issue = checkField(event.id, payload, fieldPath, spec);
    if (issue) issues.push(issue);
  }

  return issues;
}

// ─── Main entry ───────────────────────────────────────────────────────────────

export function validateEventSchema(event: DataLayerEvent): ValidationIssue[] {
  if (!event.eventName || event.isNullPush) return [];

  const ecommerceSchema = ECOMMERCE_SCHEMAS[event.eventName];
  if (ecommerceSchema) {
    return validateEcommerceEvent(event, ecommerceSchema);
  }

  const engagementSchema = ENGAGEMENT_SCHEMAS[event.eventName];
  if (engagementSchema) {
    return validateEngagementEvent(event, engagementSchema);
  }

  // Unknown event — no schema to validate against
  return [];
}
