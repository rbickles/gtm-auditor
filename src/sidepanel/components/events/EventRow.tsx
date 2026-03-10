import { useState } from 'react';
import type { ValidatedEvent } from '@/shared/types';
import { formatTime, getUrlPath } from '@/shared/utils';
import { StatusBadge } from '../layout/StatusBadge';
import { EventDetail } from './EventDetail';
import { ECOMMERCE_EVENTS } from '@/shared/constants';

interface EventRowProps {
  event: ValidatedEvent;
  index: number;
}

const STATUS_BORDER: Record<string, string> = {
  pass: 'border-l-green-600',
  warn: 'border-l-yellow-500',
  fail: 'border-l-red-600',
  unknown: 'border-l-gray-600',
};

function getDisplayLabel(event: ValidatedEvent): { text: string; className: string; pill?: string } {
  if (event.pushCategory === 'config') {
    return {
      text: event.configTarget ?? 'Tag Config',
      className: 'text-teal-400',
      pill: 'config',
    };
  }
  if (event.pushCategory === 'consent') {
    return {
      text: 'User Consent',
      className: 'text-emerald-400',
      pill: 'consent',
    };
  }
  if (event.isNullPush) {
    return { text: 'ecommerce: null', className: 'text-gray-500 italic' };
  }
  const isEcommerce = event.eventName
    ? ECOMMERCE_EVENTS.includes(event.eventName as any)
    : false;
  return {
    text: event.eventName ?? '(no event name)',
    className: isEcommerce ? 'text-purple-300' : 'text-blue-300',
  };
}

const PILL_STYLE: Record<string, string> = {
  config: 'bg-teal-900/60 text-teal-400 border border-teal-700/50',
  consent: 'bg-emerald-900/60 text-emerald-400 border border-emerald-700/50',
};

export function EventRow({ event, index }: EventRowProps) {
  const [expanded, setExpanded] = useState(false);

  const { text, className, pill } = getDisplayLabel(event);
  const borderColor = STATUS_BORDER[event.status] ?? STATUS_BORDER.unknown;

  return (
    <div className={`border-b border-gray-800/60 border-l-2 ${borderColor}`}>
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full text-left px-3 py-2 hover:bg-gray-900/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-gray-600 text-xs w-5 text-right flex-shrink-0">
            {index + 1}
          </span>

          <span className="text-gray-500 text-xs flex-shrink-0 w-16">
            {formatTime(event.timestamp)}
          </span>

          <span className={`text-xs font-semibold flex-1 truncate ${className}`}>
            {text}
          </span>

          {pill && (
            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded flex-shrink-0 ${PILL_STYLE[pill]}`}>
              {pill}
            </span>
          )}

          <StatusBadge status={event.status} />

          <span className="text-gray-600 ml-1 text-xs">
            {expanded ? '▲' : '▼'}
          </span>
        </div>

        {!expanded && (
          <div className="mt-0.5 ml-7 text-gray-600 text-xs truncate">
            {getUrlPath(event.url)}
            {event.issues.length > 0 && (
              <span className="ml-2 text-yellow-600">
                {event.issues.length} issue{event.issues.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        )}
      </button>

      {expanded && <EventDetail event={event} />}
    </div>
  );
}
