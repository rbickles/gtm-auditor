import { getDomain } from '@/shared/utils';
import type { DlFormat } from '@/shared/types';

const FORMAT_LABEL: Record<DlFormat, string> = {
  gtm: 'dataLayer',
  gtag: 'gtag.js',
  ua: 'UA Enhanced',
  unknown: '',
};

const FORMAT_STYLE: Record<DlFormat, string> = {
  gtm: 'bg-blue-900/60 text-blue-300 border border-blue-700/50',
  gtag: 'bg-orange-900/60 text-orange-300 border border-orange-700/50',
  ua: 'bg-purple-900/60 text-purple-300 border border-purple-700/50',
  unknown: '',
};

interface HeaderProps {
  currentUrl: string;
  totalEvents: number;
  isConnected: boolean;
  detectedFormats: DlFormat[];
  onClear: () => void;
}

export function Header({ currentUrl, totalEvents, isConnected, detectedFormats, onClear }: HeaderProps) {
  const domain = currentUrl ? getDomain(currentUrl) : 'No page detected';
  const visibleFormats = detectedFormats.filter((f) => f !== 'unknown');

  return (
    <div className="px-3 pt-3 pb-2 border-b border-gray-800 bg-gray-950">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-2 h-2 rounded-full flex-shrink-0 ${
              isConnected ? 'bg-green-500' : 'bg-gray-600'
            }`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
          <span className="text-xs font-semibold text-gray-200 tracking-wide">
            GTM / GA4 Auditor
          </span>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-gray-500 hover:text-gray-300 transition-colors px-2 py-0.5 rounded hover:bg-gray-800"
          title="Clear session"
        >
          Clear
        </button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-xs text-gray-500 truncate"
          title={currentUrl}
        >
          {domain}
        </span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {visibleFormats.map((fmt) => (
            <span
              key={fmt}
              className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${FORMAT_STYLE[fmt]}`}
              title={`Detected implementation: ${FORMAT_LABEL[fmt]}`}
            >
              {FORMAT_LABEL[fmt]}
            </span>
          ))}
          <span className="text-xs text-gray-600 ml-1">
            {totalEvents} event{totalEvents !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
