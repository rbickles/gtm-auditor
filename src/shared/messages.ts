import type { ValidatedEvent } from './types';

// ─── Messages from content script → service worker ───────────────────────────

export interface DataLayerPushMessage {
  type: 'DATALAYER_PUSH';
  payload: Record<string, unknown>;
  timestamp: number;
  url: string;
}

// ─── Messages from side panel → service worker (via port) ────────────────────

export interface SidePanelInitMessage {
  type: 'SIDEPANEL_INIT';
  tabId: number;
}

export interface ClearSessionMessage {
  type: 'CLEAR_SESSION';
  tabId: number;
}

export type SidePanelMessage = SidePanelInitMessage | ClearSessionMessage;

// ─── Messages from service worker → side panel (via port) ────────────────────

export interface EventUpdateMessage {
  type: 'EVENT_UPDATE';
  event: ValidatedEvent;
}

export interface SessionHydrateMessage {
  type: 'SESSION_HYDRATE';
  events: ValidatedEvent[];
}

export interface SessionClearedMessage {
  type: 'SESSION_CLEARED';
}

export interface PageNavMessage {
  type: 'PAGE_NAV';
  url: string;
}

export type ServiceWorkerMessage =
  | EventUpdateMessage
  | SessionHydrateMessage
  | SessionClearedMessage
  | PageNavMessage;

export interface SgtmDetectedMessage {
  type: 'SGTM_DETECTED';
  containerUrl: string;
  timestamp: number;
  url: string;
}

export interface PixelDetectedMessage {
  type: 'PIXEL_DETECTED';
  pixelName: string;
  pixelSrc: string;
  timestamp: number;
  url: string;
}

// ─── Chrome runtime message union ────────────────────────────────────────────

export type ChromeRuntimeMessage = DataLayerPushMessage | SgtmDetectedMessage | PixelDetectedMessage;
