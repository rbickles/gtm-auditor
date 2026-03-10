import { ECOMMERCE_EVENTS, ENGAGEMENT_EVENTS } from '@/shared/constants';

interface Props {
  expectedEvents: string[];
  onToggle: (name: string) => void;
  onReset: () => void;
  onClose: () => void;
}

function EventGroup({
  label,
  events,
  expectedEvents,
  onToggle,
}: {
  label: string;
  events: readonly string[];
  expectedEvents: string[];
  onToggle: (name: string) => void;
}) {
  return (
    <div className="mb-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5 px-1">
        {label}
      </div>
      {events.map((name) => {
        const checked = expectedEvents.includes(name);
        return (
          <label
            key={name}
            className="flex items-center gap-2.5 px-2 py-1 rounded cursor-pointer hover:bg-gray-800/60 transition-colors"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onToggle(name)}
              className="accent-blue-500 w-3.5 h-3.5 flex-shrink-0"
            />
            <span className={`text-xs font-mono ${checked ? 'text-gray-200' : 'text-gray-600 line-through'}`}>
              {name}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function ExpectedEventsPanel({ expectedEvents, onToggle, onReset, onClose }: Props) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-gray-950 border-t border-gray-800">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800 flex-shrink-0">
        <span className="text-xs font-semibold text-gray-300">Expected Events</span>
        <div className="flex items-center gap-3">
          <button
            onClick={onReset}
            className="text-[11px] text-blue-500 hover:text-blue-400 transition-colors"
          >
            Reset to default
          </button>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 transition-colors text-sm leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>
      <p className="text-[11px] text-gray-600 px-3 py-2 flex-shrink-0">
        Unchecked events are excluded from "Events Not Detected" in the exported report.
      </p>
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        <EventGroup label="Ecommerce" events={ECOMMERCE_EVENTS} expectedEvents={expectedEvents} onToggle={onToggle} />
        <EventGroup label="Engagement" events={ENGAGEMENT_EVENTS} expectedEvents={expectedEvents} onToggle={onToggle} />
      </div>
    </div>
  );
}
