import type { EventStatus, IssueSeverity } from '@/shared/types';

interface StatusBadgeProps {
  status: EventStatus;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<EventStatus, { label: string; className: string }> = {
  pass: { label: '✓ Pass', className: 'bg-green-900/60 text-green-300 border border-green-700' },
  warn: { label: '⚠ Warn', className: 'bg-yellow-900/60 text-yellow-300 border border-yellow-700' },
  fail: { label: '✕ Fail', className: 'bg-red-900/60 text-red-400 border border-red-700' },
  unknown: { label: '? Unknown', className: 'bg-gray-800 text-gray-400 border border-gray-600' },
};

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const sizeClass = size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2 py-1';
  return (
    <span className={`rounded font-mono font-semibold ${sizeClass} ${config.className}`}>
      {config.label}
    </span>
  );
}

interface SeverityBadgeProps {
  severity: IssueSeverity;
}

const SEVERITY_CONFIG: Record<IssueSeverity, { label: string; className: string }> = {
  error: { label: 'Error', className: 'bg-red-900/60 text-red-400 border border-red-700' },
  warning: { label: 'Warning', className: 'bg-yellow-900/60 text-yellow-300 border border-yellow-700' },
  info: { label: 'Info', className: 'bg-blue-900/60 text-blue-300 border border-blue-700' },
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const config = SEVERITY_CONFIG[severity];
  return (
    <span className={`rounded text-xs px-1.5 py-0.5 font-mono font-semibold ${config.className}`}>
      {config.label}
    </span>
  );
}
