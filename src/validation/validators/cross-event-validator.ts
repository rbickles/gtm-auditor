import { v4 as uuidv4 } from 'uuid';
import type {
  DataLayerEvent,
  ItemSnapshot,
  TabSession,
  ValidationIssue,
} from '@/shared/types';
import { ISSUE_CODES } from '@/shared/constants';
import { isArray, isNumber, isNonEmptyString } from '@/shared/utils';

// ─── Item registry helpers ────────────────────────────────────────────────────

function extractItems(payload: Record<string, unknown>): Record<string, unknown>[] {
  const ecommerce = payload.ecommerce as Record<string, unknown> | null | undefined;
  if (!ecommerce) return [];
  const items = ecommerce.items;
  if (!isArray(items)) return [];
  return items.filter(
    (i): i is Record<string, unknown> => i !== null && typeof i === 'object'
  );
}

// ─── Cross-event checks ───────────────────────────────────────────────────────

export function runCrossEventValidation(
  event: DataLayerEvent,
  session: TabSession
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!event.eventName || event.isNullPush) return issues;

  const items = extractItems(event.rawPayload);

  // ── 1. Price and name drift detection ─────────────────────────────────────
  for (const item of items) {
    const itemId = item.item_id;
    const itemName = item.item_name;
    const price = item.price;

    if (!isNonEmptyString(itemId)) continue;

    const existing = session.itemRegistry.get(itemId);

    if (existing) {
      // Check price drift
      if (
        isNumber(price) &&
        isNumber(existing.price) &&
        Math.abs(price - existing.price) > 0.001
      ) {
        issues.push({
          id: uuidv4(),
          eventId: event.id,
          severity: 'warning',
          code: ISSUE_CODES.PRICE_INCONSISTENCY,
          field: 'ecommerce.items[].price',
          message: `Price inconsistency for item "${itemId}": ${event.eventName} has price ${price}, but ${existing.seenInEvents[0]} had price ${existing.price}`,
          recommendation: `Ensure the same price is passed for "${itemId}" across all events (view_item, add_to_cart, purchase). Discrepancies often indicate a bug in how the product data object is constructed.`,
        });
      }

      // Check item name drift
      if (
        isNonEmptyString(itemName) &&
        isNonEmptyString(existing.item_name) &&
        itemName !== existing.item_name
      ) {
        issues.push({
          id: uuidv4(),
          eventId: event.id,
          severity: 'warning',
          code: ISSUE_CODES.ITEM_NAME_INCONSISTENCY,
          field: 'ecommerce.items[].item_name',
          message: `item_name inconsistency for item "${itemId}": ${event.eventName} has "${itemName}", but ${existing.seenInEvents[0]} had "${existing.item_name}"`,
          recommendation: `Use a consistent item_name for the same item_id across all events. Pull from a single source of truth (e.g., the product data layer or API response).`,
        });
      }
    }
  }

  // ── 2. add_to_cart without a preceding view_item for same item ────────────
  if (event.eventName === 'add_to_cart') {
    for (const item of items) {
      const itemId = item.item_id;
      if (!isNonEmptyString(itemId)) continue;

      const existing = session.itemRegistry.get(itemId);
      const hasViewItem =
        existing?.seenInEvents.includes('view_item') ||
        session.seenEventNames.has('view_item');

      if (!hasViewItem) {
        issues.push({
          id: uuidv4(),
          eventId: event.id,
          severity: 'info',
          code: ISSUE_CODES.ADD_TO_CART_WITHOUT_VIEW_ITEM,
          message: `add_to_cart fired for item "${itemId}" without a preceding view_item event in this session`,
          recommendation: `Verify that view_item fires when a user lands on the product detail page before they add to cart. This may indicate the PDP tracking is missing.`,
        });
      }
    }
  }

  // ── 3. Purchase without begin_checkout ────────────────────────────────────
  if (
    event.eventName === 'purchase' &&
    !session.seenEventNames.has('begin_checkout')
  ) {
    issues.push({
      id: uuidv4(),
      eventId: event.id,
      severity: 'warning',
      code: ISSUE_CODES.MISSING_FUNNEL_EVENT,
      message: `purchase fired without a preceding begin_checkout event in this session`,
      recommendation: `Ensure begin_checkout fires when the user enters the checkout flow. If using a one-page checkout, trigger it when the checkout page/component loads.`,
    });
  }

  // ── 4. Orphaned null push (null push not followed by real ecommerce event) ─
  // Note: this check is done AFTER we detect that the new event is NOT an
  // ecommerce event but a null push was pending
  if (
    session.nullPushPending &&
    !isEcommercePayload(event.rawPayload) &&
    !event.isNullPush
  ) {
    // Find the most recent event to attach this issue to (the null push itself)
    const lastEvent = session.events[session.events.length - 1];
    if (lastEvent?.isNullPush) {
      issues.push({
        id: uuidv4(),
        eventId: lastEvent.id, // Attach to the null push event
        severity: 'info',
        code: ISSUE_CODES.ORPHANED_NULL_PUSH,
        message: `An ecommerce: null push was not followed by an ecommerce event`,
        recommendation: `ecommerce: null pushes should immediately precede an ecommerce event. If you're clearing ecommerce data between pages, ensure the real event follows promptly.`,
      });
    }
  }

  return issues;
}

// ─── Update item registry ─────────────────────────────────────────────────────

export function updateItemRegistry(
  session: TabSession,
  event: DataLayerEvent
): void {
  if (!event.eventName || event.isNullPush) return;

  const items = extractItems(event.rawPayload);

  for (const item of items) {
    const itemId = item.item_id;
    if (!isNonEmptyString(itemId)) continue;

    const existing = session.itemRegistry.get(itemId);

    if (existing) {
      if (!existing.seenInEvents.includes(event.eventName)) {
        existing.seenInEvents.push(event.eventName);
      }
      // Update to latest values
      if (isNumber(item.price)) existing.price = item.price as number;
      if (isNonEmptyString(item.item_name))
        existing.item_name = item.item_name as string;
    } else {
      const snapshot: ItemSnapshot = {
        item_id: itemId,
        item_name: isNonEmptyString(item.item_name)
          ? (item.item_name as string)
          : '',
        price: isNumber(item.price) ? (item.price as number) : 0,
        seenInEvents: [event.eventName],
      };
      session.itemRegistry.set(itemId, snapshot);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isEcommercePayload(payload: Record<string, unknown>): boolean {
  return (
    typeof payload.ecommerce === 'object' && payload.ecommerce !== null
  );
}
