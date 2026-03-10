import { useMemo } from 'react';
import type { ValidatedEvent, ValidationIssue } from '@/shared/types';
import { IssueCard } from './IssueCard';
import { sortBySeverity, SEVERITY_ORDER } from '@/shared/utils';

interface IssuesListProps {
  events: ValidatedEvent[];
}

interface IssueWithContext extends ValidationIssue {
  eventName?: string;
}

export function IssuesList({ events }: IssuesListProps) {
  const allIssues = useMemo((): IssueWithContext[] => {
    const issues: IssueWithContext[] = [];
    for (const event of events) {
      for (const issue of event.issues) {
        issues.push({ ...issue, eventName: event.eventName ?? undefined });
      }
    }
    return sortBySeverity(issues) as IssueWithContext[];
  }, [events]);

  const errorCount = allIssues.filter((i) => i.severity === 'error').length;
  const warnCount = allIssues.filter((i) => i.severity === 'warning').length;
  const infoCount = allIssues.filter((i) => i.severity === 'info').length;

  if (allIssues.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-600 text-xs text-center px-6">
        <div className="text-2xl mb-2">✅</div>
        <div>No issues detected</div>
        <div className="mt-1 text-gray-700">
          Keep browsing to capture more events
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Summary bar */}
      <div className="px-3 py-2 border-b border-gray-800 bg-gray-900/40 flex gap-3 text-xs">
        {errorCount > 0 && (
          <span className="text-red-400 font-semibold">{errorCount} error{errorCount !== 1 ? 's' : ''}</span>
        )}
        {warnCount > 0 && (
          <span className="text-yellow-400 font-semibold">{warnCount} warning{warnCount !== 1 ? 's' : ''}</span>
        )}
        {infoCount > 0 && (
          <span className="text-blue-400">{infoCount} info</span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {allIssues.map((issue) => (
          <IssueCard key={issue.id} issue={issue} eventName={issue.eventName} />
        ))}
      </div>
    </div>
  );
}
