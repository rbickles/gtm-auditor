import { useState, useMemo } from 'react';
import { useEventStore } from './hooks/useEventStore';
import { useExpectedEvents } from './hooks/useExpectedEvents';
import type { DlFormat } from '@/shared/types';
import { Header } from './components/layout/Header';
import { TabNav, type TabId } from './components/layout/TabNav';
import { EventLog } from './components/events/EventLog';
import { IssuesList } from './components/issues/IssuesList';
import { RecommendationsList } from './components/recommendations/RecommendationsList';
import { ExpectedEventsPanel } from './components/settings/ExpectedEventsPanel';
import { ExportButton } from './components/export/ExportButton';

export function App() {
  const { state, clearSession } = useEventStore();
  const { expectedEvents, toggle, resetToDefault } = useExpectedEvents();
  const [activeTab, setActiveTab] = useState<TabId>('events');
  const [showSettings, setShowSettings] = useState(false);

  const totalIssues = state.events.reduce((sum, e) => sum + e.issues.length, 0);
  const uniqueRecommendations = new Set(
    state.events.flatMap((e) => e.issues.map((i) => i.code))
  ).size;

  const detectedFormats = useMemo<DlFormat[]>(() => {
    const seen = new Set(state.events.map((e) => e.dlFormat));
    const order: DlFormat[] = ['gtm', 'gtag', 'ua'];
    return order.filter((f) => seen.has(f));
  }, [state.events]);

  return (
    <div className="flex flex-col h-screen bg-gray-950 overflow-hidden relative">
      <Header
        currentUrl={state.currentUrl}
        totalEvents={state.events.length}
        isConnected={state.isConnected}
        detectedFormats={detectedFormats}
        onClear={clearSession}
      />

      <TabNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={{
          events: state.events.length,
          issues: totalIssues,
          recommendations: uniqueRecommendations,
        }}
      />

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeTab === 'events' && <EventLog events={state.events} />}
        {activeTab === 'issues' && <IssuesList events={state.events} />}
        {activeTab === 'recommendations' && (
          <RecommendationsList events={state.events} />
        )}
      </div>

      {/* Footer with export */}
      <div className="px-3 py-2 border-t border-gray-800 bg-gray-950 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600">
            {state.events.filter((e) => e.status === 'fail').length} errors ·{' '}
            {state.events.filter((e) => e.status === 'warn').length} warnings ·{' '}
            {state.events.filter((e) => e.status === 'pass').length} pass
          </span>
          <button
            onClick={() => setShowSettings(true)}
            className="text-gray-600 hover:text-gray-300 transition-colors text-sm"
            title="Configure expected events"
          >
            ⚙
          </button>
        </div>
        <ExportButton events={state.events} currentUrl={state.currentUrl} expectedEvents={expectedEvents} />
      </div>

      {showSettings && (
        <ExpectedEventsPanel
          expectedEvents={expectedEvents}
          onToggle={toggle}
          onReset={resetToDefault}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
