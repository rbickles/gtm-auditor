import { SeverityBadge } from '../layout/StatusBadge';
import type { ValidatedEvent } from '@/shared/types';

interface EventDetailProps {
  event: ValidatedEvent;
}

// Simple syntax-highlighted JSON renderer
function JsonValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null) return <span className="json-null">null</span>;
  if (value === undefined) return <span className="json-null">undefined</span>;
  if (typeof value === 'boolean') return <span className="json-boolean">{String(value)}</span>;
  if (typeof value === 'number') return <span className="json-number">{value}</span>;
  if (typeof value === 'string') return <span className="json-string">"{value}"</span>;

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-gray-400">[]</span>;
    return (
      <span>
        {'[\n'}
        {value.map((item, i) => (
          <span key={i}>
            {'  '.repeat(depth + 1)}
            <JsonValue value={item} depth={depth + 1} />
            {i < value.length - 1 ? ',' : ''}
            {'\n'}
          </span>
        ))}
        {'  '.repeat(depth)}
        {']'}
      </span>
    );
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return <span className="text-gray-400">{'{}'}</span>;
    return (
      <span>
        {'{\n'}
        {entries.map(([k, v], i) => (
          <span key={k}>
            {'  '.repeat(depth + 1)}
            <span className="json-key">"{k}"</span>
            {': '}
            <JsonValue value={v} depth={depth + 1} />
            {i < entries.length - 1 ? ',' : ''}
            {'\n'}
          </span>
        ))}
        {'  '.repeat(depth)}
        {'}'}
      </span>
    );
  }

  return <span>{String(value)}</span>;
}

export function EventDetail({ event }: EventDetailProps) {
  return (
    <div className="border-t border-gray-800 bg-gray-950">
      {/* Issues section */}
      {event.issues.length > 0 && (
        <div className="px-3 py-2 border-b border-gray-800">
          <div className="text-xs text-gray-500 mb-1.5 font-semibold uppercase tracking-wider">
            Issues ({event.issues.length})
          </div>
          <div className="space-y-1.5">
            {event.issues.map((issue) => (
              <div key={issue.id} className="text-xs">
                <div className="flex items-start gap-2">
                  <SeverityBadge severity={issue.severity} />
                  <span className="text-gray-300 flex-1">{issue.message}</span>
                </div>
                {issue.field && (
                  <div className="mt-0.5 ml-14 text-gray-600 font-mono">
                    field: {issue.field}
                  </div>
                )}
                <div className="mt-1 ml-14 text-blue-300/80 text-xs">
                  ↳ {issue.recommendation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Raw payload */}
      <div className="px-3 py-2">
        <div className="text-xs text-gray-500 mb-1.5 font-semibold uppercase tracking-wider">
          Raw Payload
        </div>
        <pre className="text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap break-all">
          <JsonValue value={event.rawPayload} />
        </pre>
      </div>
    </div>
  );
}
