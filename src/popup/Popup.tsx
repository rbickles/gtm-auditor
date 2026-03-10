import { useEffect, useState } from 'react';

export function Popup() {
  const [opening, setOpening] = useState(false);

  const openSidePanel = async () => {
    setOpening(true);
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.sidePanel.open({ tabId: tab.id });
      window.close();
    }
    setOpening(false);
  };

  useEffect(() => {
    // Auto-open side panel on popup click
    openSidePanel();
  }, []);

  return (
    <div
      style={{
        width: 220,
        padding: '16px',
        background: '#0f172a',
        color: '#e2e8f0',
        fontFamily: 'monospace',
        fontSize: 13,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 8, color: '#fff' }}>
        GTM / GA4 Auditor
      </div>
      <div style={{ color: '#64748b', fontSize: 11, marginBottom: 12 }}>
        Opens the audit side panel
      </div>
      <button
        onClick={openSidePanel}
        disabled={opening}
        style={{
          width: '100%',
          padding: '8px',
          background: '#1d4ed8',
          color: 'white',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        {opening ? 'Opening...' : 'Open Auditor Panel'}
      </button>
    </div>
  );
}
