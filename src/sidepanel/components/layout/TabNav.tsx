export type TabId = 'events' | 'issues' | 'recommendations';

interface TabNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  counts: { events: number; issues: number; recommendations: number };
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'issues', label: 'Issues' },
  { id: 'recommendations', label: 'Fixes' },
];

export function TabNav({ activeTab, onTabChange, counts }: TabNavProps) {
  return (
    <div className="flex border-b border-gray-800 bg-gray-950">
      {TABS.map((tab) => {
        const count = counts[tab.id];
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors relative ${
              isActive
                ? 'text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-500'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab.label}
            {count > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
