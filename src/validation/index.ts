import type { DataLayerEvent, ValidationIssue } from '@/shared/types';
import { validateEventSchema } from './validators/event-validator';

export { updateItemRegistry } from './validators/cross-event-validator';
export { runCrossEventValidation } from './validators/cross-event-validator';

/**
 * Run schema-based validation on a single event.
 * Cross-event validation is handled separately in the service worker
 * after the item registry is consulted.
 */
export function validateEvent(event: DataLayerEvent): ValidationIssue[] {
  if (event.isNullPush) return [];
  return validateEventSchema(event);
}
