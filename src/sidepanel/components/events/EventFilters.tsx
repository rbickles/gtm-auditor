import type { EventStatus } from '@/shared/types';

export interface FilterState {
  status: EventStatus | 'all';
  eventType: 'all' | 'ecommerce' | 'engagement' | 'other';
  search: string;
}

interface EventFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
}

const STATUS_OPTIONS: { value: FilterState['status']; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'fail', label: '✕ Fail' },
  { value: 'warn', label: '⚠ Warn' },
  { value: 'pass', label: '✓ Pass' },
];

export function EventFilters({ filters, onChange }: EventFiltersProps) {
  return (
    <div className="px-3 py-2 border-b border-gray-800 bg-gray-900/40 space-y-2">
      <input
        type="text"
        placeholder="Filter by event name..."
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        className="w-full bg-gray-800 text-gray-200 text-xs px-2 py-1.5 rounded border border-gray-700 focus:outline-none focus:border-blue-600 placeholder-gray-600"
      />
      <div className="flex gap-1">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange({ ...filters, status: opt.value })}
            className={`flex-1 text-xs py-1 rounded transition-colors ${
              filters.status === opt.value
                ? 'bg-blue-700 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
