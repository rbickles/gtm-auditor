import { useMemo } from 'react';
import type { ValidatedEvent } from '@/shared/types';

interface RecommendationsListProps {
  events: ValidatedEvent[];
}

interface Recommendation {
  code: string;
  severity: string;
  recommendation: string;
  affectedEvents: string[];
  count: number;
}

export function RecommendationsList({ events }: RecommendationsListProps) {
  const recommendations = useMemo((): Recommendation[] => {
    const map = new Map<string, Recommendation>();

    for (const event of events) {
      for (const issue of event.issues) {
        const existing = map.get(issue.code);
        if (existing) {
          existing.count++;
          if (event.eventName && !existing.affectedEvents.includes(event.eventName)) {
            existing.affectedEvents.push(event.eventName);
          }
        } else {
          map.set(issue.code, {
            code: issue.code,
            severity: issue.severity,
            recommendation: issue.recommendation,
            affectedEvents: event.eventName ? [event.eventName] : [],
            count: 1,
          });
        }
      }
    }

    // Sort: errors first, then warnings, then info
    const order: Record<string, number> = { error: 0, warning: 1, info: 2 };
    return [...map.values()].sort(
      (a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3)
    );
  }, [events]);

  if (recommendations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-600 text-xs text-center px-6">
        <div className="text-2xl mb-2">🎉</div>
        <div>No recommendations yet</div>
        <div className="mt-1 text-gray-700">
          Issues will generate fix recommendations here
        </div>
      </div>
    );
  }

  const severityColor: Record<string, string> = {
    error: 'border-l-red-600 bg-red-950/20',
    warning: 'border-l-yellow-500 bg-yellow-950/20',
    info: 'border-l-blue-600 bg-blue-950/20',
  };

  const severityLabel: Record<string, string> = {
    error: '🔴',
    warning: '🟡',
    info: '🔵',
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {recommendations.map((rec, idx) => (
        <div
          key={rec.code}
          className={`px-3 py-3 border-b border-gray-800 border-l-2 ${severityColor[rec.severity] ?? ''}`}
        >
          <div className="flex items-start gap-2 mb-1.5">
            <span className="text-sm">{severityLabel[rec.severity]}</span>
            <div className="flex-1">
              <div className="text-xs font-semibold text-gray-200 mb-0.5">
                #{idx + 1} — {rec.code.replace(/_/g, ' ')}
              </div>
              {rec.affectedEvents.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {rec.affectedEvents.map((e) => (
                    <span
                      key={e}
                      className="text-xs bg-gray-800 text-purple-300 px-1.5 py-0.5 rounded font-mono"
                    >
                      {e}
                    </span>
                  ))}
                  {rec.count > 1 && (
                    <span className="text-xs text-gray-500">
                      ({rec.count} occurrences)
                    </span>
                  )}
                </div>
              )}
              <div className="text-xs text-gray-300 leading-relaxed">
                {rec.recommendation}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
