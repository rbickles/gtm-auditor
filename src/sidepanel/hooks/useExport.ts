import { useCallback } from 'react';
import type { ValidatedEvent } from '@/shared/types';
import { generateReport } from '@/report/report-generator';

export function useExport(events: ValidatedEvent[], currentUrl: string, expectedEvents: string[]) {
  const exportReport = useCallback(() => {
    const html = generateReport(events, currentUrl, expectedEvents);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    // Open in a new tab — the report page auto-triggers window.print()
    // so the browser's Save as PDF dialog appears immediately
    chrome.tabs.create({ url });
  }, [events, currentUrl, expectedEvents]);

  return { exportReport };
}
