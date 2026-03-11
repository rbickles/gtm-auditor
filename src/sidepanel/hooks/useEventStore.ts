import { useEffect, useReducer, useRef, useCallback } from 'react';
import type { ValidatedEvent } from '@/shared/types';
import type { ServiceWorkerMessage, SidePanelMessage } from '@/shared/messages';

// ─── State ────────────────────────────────────────────────────────────────────

interface EventStoreState {
  events: ValidatedEvent[];
  tabId: number | null;
  currentUrl: string;
  isConnected: boolean;
}

const initialState: EventStoreState = {
  events: [],
  tabId: null,
  currentUrl: '',
  isConnected: false,
};

// ─── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_TAB'; tabId: number }
  | { type: 'SET_CONNECTED'; connected: boolean }
  | { type: 'HYDRATE'; events: ValidatedEvent[] }
  | { type: 'ADD_EVENT'; event: ValidatedEvent }
  | { type: 'CLEAR' }
  | { type: 'SET_URL'; url: string };

function reducer(state: EventStoreState, action: Action): EventStoreState {
  switch (action.type) {
    case 'SET_TAB':
      return { ...state, tabId: action.tabId };
    case 'SET_CONNECTED':
      return { ...state, isConnected: action.connected };
    case 'HYDRATE': {
      // Merge incoming events with existing ones (dedup by id, sort by timestamp).
      // This prevents SW restarts from wiping events the panel already has.
      const existingIds = new Set(state.events.map((e) => e.id));
      const incoming = action.events.filter((e) => !existingIds.has(e.id));
      if (incoming.length === 0) return state;
      const merged = [...state.events, ...incoming].sort((a, b) => a.timestamp - b.timestamp);
      return { ...state, events: merged };
    }
    case 'ADD_EVENT': {
      const url = action.event.url || state.currentUrl;
      return {
        ...state,
        events: [...state.events, action.event],
        currentUrl: url,
      };
    }
    case 'CLEAR':
      return { ...state, events: [], currentUrl: '' };
    case 'SET_URL':
      return { ...state, currentUrl: action.url };
    default:
      return state;
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useEventStore() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const portRef = useRef<chrome.runtime.Port | null>(null);
  const tabIdRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSession = useCallback(() => {
    if (portRef.current && tabIdRef.current !== null) {
      const msg: SidePanelMessage = { type: 'CLEAR_SESSION', tabId: tabIdRef.current };
      portRef.current.postMessage(msg);
    }
  }, []);

  const connect = useCallback((tabId: number) => {
    if (!mountedRef.current) return;

    // Clean up any existing port
    if (portRef.current) {
      try { portRef.current.disconnect(); } catch { /* ignore */ }
      portRef.current = null;
    }

    const port = chrome.runtime.connect({ name: 'sidepanel' });
    portRef.current = port;

    port.postMessage({ type: 'SIDEPANEL_INIT', tabId } satisfies SidePanelMessage);
    dispatch({ type: 'SET_CONNECTED', connected: true });

    port.onMessage.addListener((msg: ServiceWorkerMessage) => {
      if (!mountedRef.current) return;
      switch (msg.type) {
        case 'SESSION_HYDRATE':
          dispatch({ type: 'HYDRATE', events: msg.events });
          if (msg.events.length > 0) {
            dispatch({ type: 'SET_URL', url: msg.events[msg.events.length - 1].url });
          }
          break;
        case 'EVENT_UPDATE':
          dispatch({ type: 'ADD_EVENT', event: msg.event });
          break;
        case 'SESSION_CLEARED':
          dispatch({ type: 'CLEAR' });
          break;
        case 'PAGE_NAV':
          dispatch({ type: 'SET_URL', url: msg.url });
          break;
      }
    });

    port.onDisconnect.addListener(() => {
      if (!mountedRef.current) return;
      portRef.current = null;
      dispatch({ type: 'SET_CONNECTED', connected: false });

      // Service worker was killed — reconnect after a short delay to let it restart
      reconnectTimerRef.current = setTimeout(() => {
        if (mountedRef.current) connect(tabId);
      }, 500);
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!mountedRef.current) return;
      const tab = tabs[0];
      if (!tab?.id) return;

      tabIdRef.current = tab.id;
      dispatch({ type: 'SET_TAB', tabId: tab.id });
      connect(tab.id);
    });

    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (portRef.current) {
        try { portRef.current.disconnect(); } catch { /* ignore */ }
        portRef.current = null;
      }
    };
  }, [connect]);

  return { state, clearSession };
}
