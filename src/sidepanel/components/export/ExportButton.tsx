import type { ValidatedEvent } from '@/shared/types';
import { useExport } from '@/sidepanel/hooks/useExport';

interface ExportButtonProps {
  events: ValidatedEvent[];
  currentUrl: string;
  expectedEvents: string[];
}

export function ExportButton({ events, currentUrl, expectedEvents }: ExportButtonProps) {
  const { exportReport } = useExport(events, currentUrl, expectedEvents);

  return (
    <button
      onClick={exportReport}
      disabled={events.length === 0}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-blue-700 hover:bg-blue-600 disabled:bg-gray-800 disabled:text-gray-600 text-white rounded transition-colors font-medium"
      title={events.length === 0 ? 'No events to export' : 'Export audit report as PDF'}
    >
      <span>⬇</span>
      Export Report
    </button>
  );
}
