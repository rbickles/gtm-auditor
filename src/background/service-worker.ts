import { v4 as uuidv4 } from 'uuid';
import type { DataLayerEvent, DlFormat, PushCategory, TabSession, ValidatedEvent } from '@/shared/types';
import type {
  ChromeRuntimeMessage,
  ServiceWorkerMessage,
  SidePanelMessage,
} from '@/shared/messages';
import {
  validateEvent,
  runCrossEventValidation,
  updateItemRegistry,
} from '@/validation/index';
import { deriveStatus } from '@/shared/utils';

// ─── Config tag ID → human-readable service name ──────────────────────────────

function resolveConfigTarget(tagId: string): string {
  if (tagId.startsWith('G-')) return 'Google Analytics 4';
  if (tagId.startsWith('UA-')) return 'Universal Analytics';
  if (tagId.startsWith('AW-')) return 'Google Ads';
  if (tagId.startsWith('GTM-')) return 'Google Tag Manager';
  if (tagId.startsWith('DC-')) return 'Floodlight / DV360';
  if (tagId.startsWith('GT-')) return 'Google Tag (Unified)';
  // Numeric-only IDs are commonly Facebook Pixel
  if (/^\d+$/.test(tagId)) return `Facebook Pixel (${tagId})`;
  return tagId;
}

// ─── In-memory state ──────────────────────────────────────────────────────────
// These Maps live only for the lifetime of the service worker.
// When Chrome kills the SW (after ~30s idle), state is lost — this is the
// intentional "session only" behavior.

const sessions = new Map<number, TabSession>();
const sidePanelPorts = new Map<number, chrome.runtime.Port>();

// ─── Session management ───────────────────────────────────────────────────────

function getOrCreateSession(tabId: number, url: string): TabSession {
  if (!sessions.has(tabId)) {
    sessions.set(tabId, {
      tabId,
      startUrl: url,
      events: [],
      itemRegistry: new Map(),
      nullPushPending: false,
      seenEventNames: new Set(),
      configTags: new Map(),
    });
  }
  return sessions.get(tabId)!;
}

function clearSession(tabId: number) {
  sessions.delete(tabId);
}

// ─── Incoming dataLayer pushes from content scripts ──────────────────────────

chrome.runtime.onMessage.addListener(
  (message: ChromeRuntimeMessage, sender, _sendResponse) => {
    if (message.type !== 'DATALAYER_PUSH') return false;

    const tabId = sender.tab?.id;
    if (tabId === undefined) return false;

    const session = getOrCreateSession(tabId, message.url);

    const payload = message.payload;
    let eventName: string | null = null;
    let dlFormat: DlFormat = 'unknown';
    let pushCategory: PushCategory = 'data';
    let configTarget: string | undefined;

    const gtagCmd = typeof payload?.['0'] === 'string' ? payload['0'] : null;

    if (gtagCmd === 'consent') {
      // gtag('consent', 'default'|'update', {...})
      dlFormat = 'gtag';
      pushCategory = 'consent';
    } else if (gtagCmd === 'config' && typeof payload?.['1'] === 'string') {
      // gtag('config', 'AW-xxx', {...})
      dlFormat = 'gtag';
      pushCategory = 'config';
      configTarget = resolveConfigTarget(payload['1'] as string);
    } else if (gtagCmd === 'event' && typeof payload?.['1'] === 'string') {
      // gtag('event', 'name', {...}) — Arguments serialized as object {"0":"event","1":"name",...}
      eventName = payload['1'] as string;
      dlFormat = 'gtag';
      pushCategory = 'event';
    } else if (Array.isArray(payload) && payload[0] === 'event' && typeof payload[1] === 'string') {
      // gtag('event', 'name', {...}) — serialized as array
      eventName = payload[1] as string;
      dlFormat = 'gtag';
      pushCategory = 'event';
    } else if (typeof payload?.event === 'string') {
      // Standard GTM / dataLayer format: { event: 'name', ... }
      eventName = payload.event;
      dlFormat = 'gtm';
      pushCategory = 'event';
    } else if (typeof payload?.eventName === 'string') {
      // Some implementations use 'eventName' instead of 'event'
      eventName = payload.eventName;
      dlFormat = 'gtm';
      pushCategory = 'event';
    } else if (payload?.ecommerce === null) {
      // Ecommerce clear push: { ecommerce: null }
      pushCategory = 'ecommerce_clear';
    } else if (payload?.ecommerce && typeof payload.ecommerce === 'object') {
      // Universal Analytics Enhanced Ecommerce — infer event from action key
      dlFormat = 'ua';
      const ec = payload.ecommerce as Record<string, unknown>;
      if (ec.add) eventName = 'add_to_cart';
      else if (ec.remove) eventName = 'remove_from_cart';
      else if (ec.checkout) eventName = 'begin_checkout';
      else if (ec.purchase) eventName = 'purchase';
      else if (ec.detail) eventName = 'view_item';
      else if (ec.impressions) eventName = 'view_item_list';
      else if (ec.click) eventName = 'select_item';
      pushCategory = eventName ? 'event' : 'data';
    }

    // Build the raw event object
    const rawEvent: DataLayerEvent = {
      id: uuidv4(),
      tabId,
      timestamp: message.timestamp,
      url: message.url,
      rawPayload: payload,
      eventName,
      dlFormat,
      pushCategory,
      configTarget,
      isNullPush: pushCategory === 'ecommerce_clear',
    };

    // Schema validation
    const schemaIssues = validateEvent(rawEvent);

    // Cross-event validation (uses session state)
    const crossIssues = runCrossEventValidation(rawEvent, session);

    // Config tag duplicate detection
    const tagIssues: import('@/shared/types').ValidationIssue[] = [];
    if (pushCategory === 'config' && configTarget && typeof payload?.['1'] === 'string') {
      const tagId = payload['1'] as string;
      const seenIds = session.configTags.get(configTarget) ?? [];
      if (!seenIds.includes(tagId)) {
        if (seenIds.length > 0) {
          // A second distinct ID for the same tag type — warn
          tagIssues.push({
            id: uuidv4(),
            eventId: rawEvent.id,
            severity: 'warning',
            code: 'DUPLICATE_TAG_ID',
            message: `Multiple ${configTarget} IDs detected: ${[...seenIds, tagId].join(', ')}`,
            recommendation: `Best practice is a single ${configTarget} tag per site. Multiple IDs can cause duplicate tracking and inflated data.`,
          });
        }
        session.configTags.set(configTarget, [...seenIds, tagId]);
      }
    }

    const allIssues = [...schemaIssues, ...crossIssues, ...tagIssues];

    const validatedEvent: ValidatedEvent = {
      ...rawEvent,
      issues: allIssues,
      status: deriveStatus(allIssues),
    };

    // Update session state
    session.events.push(validatedEvent);
    if (rawEvent.eventName) {
      session.seenEventNames.add(rawEvent.eventName);
    }
    updateItemRegistry(session, rawEvent);
    session.nullPushPending = rawEvent.isNullPush;

    // Push to connected side panel for this tab
    const port = sidePanelPorts.get(tabId);
    if (port) {
      try {
        const msg: ServiceWorkerMessage = {
          type: 'EVENT_UPDATE',
          event: validatedEvent,
        };
        port.postMessage(msg);
      } catch {
        // Port may have disconnected
        sidePanelPorts.delete(tabId);
      }
    }

    return false;
  }
);

// ─── Side panel port connections ──────────────────────────────────────────────

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'sidepanel') return;

  port.onMessage.addListener((msg: SidePanelMessage) => {
    if (msg.type === 'SIDEPANEL_INIT') {
      const { tabId } = msg;
      sidePanelPorts.set(tabId, port);

      // Hydrate side panel with any events captured while it was closed
      const session = sessions.get(tabId);
      if (session && session.events.length > 0) {
        try {
          const hydrate: ServiceWorkerMessage = {
            type: 'SESSION_HYDRATE',
            events: session.events,
          };
          port.postMessage(hydrate);
        } catch {
          // Port already disconnected
        }
      }
    }

    if (msg.type === 'CLEAR_SESSION') {
      const { tabId } = msg;
      clearSession(tabId);
      try {
        const cleared: ServiceWorkerMessage = { type: 'SESSION_CLEARED' };
        port.postMessage(cleared);
      } catch {
        // ignore
      }
    }
  });

  port.onDisconnect.addListener(() => {
    for (const [tabId, p] of sidePanelPorts.entries()) {
      if (p === port) {
        sidePanelPorts.delete(tabId);
        break;
      }
    }
  });
});

// ─── Track page navigations without clearing the session ─────────────────────
// The full journey across pages is intentionally preserved.
// The "Clear" button is the only way to reset the session.

chrome.webNavigation.onCommitted.addListener(({ tabId, frameId, url }) => {
  // Only process main frame navigations
  if (frameId !== 0) return;

  const port = sidePanelPorts.get(tabId);
  if (port) {
    try {
      port.postMessage({ type: 'PAGE_NAV', url } satisfies ServiceWorkerMessage);
    } catch {
      sidePanelPorts.delete(tabId);
    }
  }
});

// Keep service worker alive by listening to tab removal
chrome.tabs.onRemoved.addListener((tabId) => {
  clearSession(tabId);
  sidePanelPorts.delete(tabId);
});

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
  }
});
