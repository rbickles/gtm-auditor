import type { ValidatedEvent } from '@/shared/types';
import { EventRow } from './EventRow';
import { EventFilters, type FilterState } from './EventFilters';
import { ECOMMERCE_EVENTS, ENGAGEMENT_EVENTS } from '@/shared/constants';
import { getUrlPath } from '@/shared/utils';
import { useState, useMemo } from 'react';

interface EventLogProps {
  events: ValidatedEvent[];
}

function matchesFilter(event: ValidatedEvent, filters: FilterState): boolean {
  if (filters.status !== 'all' && event.status !== filters.status) return false;

  if (filters.search) {
    const q = filters.search.toLowerCase();
    const name = (event.eventName ?? '').toLowerCase();
    if (!name.includes(q)) return false;
  }

  if (filters.eventType !== 'all') {
    const name = event.eventName ?? '';
    if (filters.eventType === 'ecommerce' && !ECOMMERCE_EVENTS.includes(name as any)) return false;
    if (filters.eventType === 'engagement' && !ENGAGEMENT_EVENTS.includes(name as any)) return false;
    if (filters.eventType === 'other') {
      const isKnown =
        ECOMMERCE_EVENTS.includes(name as any) || ENGAGEMENT_EVENTS.includes(name as any);
      if (isKnown) return false;
    }
  }

  return true;
}

function PageDivider({ url, pageNum }: { url: string; pageNum: number }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-900/80 border-y border-gray-800 sticky top-0 z-10">
      <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex-shrink-0">
        Page {pageNum}
      </span>
      <span className="text-[10px] text-gray-500 truncate font-mono" title={url}>
        {getUrlPath(url)}
      </span>
    </div>
  );
}

export function EventLog({ events }: EventLogProps) {
  const [filters, setFilters] = useState<FilterState>({
    status: 'all',
    eventType: 'all',
    search: '',
  });

  const filtered = useMemo(
    () => events
      .filter((e) => e.pushCategory !== 'ecommerce_clear' && e.pushCategory !== 'data')
      .filter((e) => matchesFilter(e, filters)),
    [events, filters]
  );

  // Build render items — insert a page divider whenever the URL changes
  const renderItems = useMemo(() => {
    type Item =
      | { kind: 'divider'; url: string; pageNum: number; key: string }
      | { kind: 'event'; event: ValidatedEvent; index: number };

    const items: Item[] = [];
    let lastUrl: string | null = null;
    let pageNum = 0;
    let eventIndex = 0;

    for (const event of filtered) {
      const eventUrl = event.url;
      if (eventUrl !== lastUrl) {
        pageNum++;
        items.push({ kind: 'divider', url: eventUrl, pageNum, key: `div-${eventUrl}-${pageNum}` });
        lastUrl = eventUrl;
      }
      items.push({ kind: 'event', event, index: eventIndex++ });
    }

    return items;
  }, [filtered]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <EventFilters filters={filters} onChange={setFilters} />

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-600 text-xs text-center px-6">
            {events.length === 0 ? (
              <>
                <div className="text-2xl mb-2">📡</div>
                <div>Listening for dataLayer events...</div>
                <div className="mt-1 text-gray-700">
                  Browse the page to capture events
                </div>
              </>
            ) : (
              <div>No events match the current filter</div>
            )}
          </div>
        ) : (
          renderItems.map((item) =>
            item.kind === 'divider' ? (
              <PageDivider key={item.key} url={item.url} pageNum={item.pageNum} />
            ) : (
              <EventRow key={item.event.id} event={item.event} index={item.index} />
            )
          )
        )}
      </div>
    </div>
  );
}
