import { useState, useEffect, useCallback } from 'react';
import { ALL_AUDITABLE_EVENTS } from '@/shared/constants';

const STORAGE_KEY = 'expectedEvents';

export function useExpectedEvents() {
  const [expectedEvents, setExpectedEvents] = useState<string[]>(ALL_AUDITABLE_EVENTS);

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      if (Array.isArray(result[STORAGE_KEY])) {
        setExpectedEvents(result[STORAGE_KEY]);
      }
    });
  }, []);

  const toggle = useCallback((eventName: string) => {
    setExpectedEvents((prev) => {
      const next = prev.includes(eventName)
        ? prev.filter((e) => e !== eventName)
        : [...prev, eventName];
      chrome.storage.local.set({ [STORAGE_KEY]: next });
      return next;
    });
  }, []);

  const resetToDefault = useCallback(() => {
    setExpectedEvents(ALL_AUDITABLE_EVENTS);
    chrome.storage.local.set({ [STORAGE_KEY]: ALL_AUDITABLE_EVENTS });
  }, []);

  return { expectedEvents, toggle, resetToDefault };
}
