import type { ValidationIssue } from '@/shared/types';
import { SeverityBadge } from '../layout/StatusBadge';

interface IssueCardProps {
  issue: ValidationIssue;
  eventName?: string;
}

export function IssueCard({ issue, eventName }: IssueCardProps) {
  return (
    <div className="px-3 py-2.5 border-b border-gray-800 hover:bg-gray-900/40 transition-colors">
      <div className="flex items-start gap-2 mb-1">
        <SeverityBadge severity={issue.severity} />
        {eventName && (
          <span className="text-xs text-purple-400 font-mono">{eventName}</span>
        )}
      </div>
      <div className="text-xs text-gray-300 mb-1">{issue.message}</div>
      {issue.field && (
        <div className="text-xs text-gray-600 font-mono mb-1">
          field: {issue.field}
        </div>
      )}
      <div className="text-xs text-blue-300/80">
        ↳ {issue.recommendation}
      </div>
    </div>
  );
}
