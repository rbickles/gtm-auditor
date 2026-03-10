// ─────────────────────────────────────────────────────────────────────────────
// content-script.ts — runs in Chrome's isolated content script context.
//
// Responsibilities:
//   1. Inject injected.js into the real page context at document_start
//   2. Listen for GTM_AUDITOR_PUSH messages from the page
//   3. Relay them to the service worker via chrome.runtime.sendMessage
// ─────────────────────────────────────────────────────────────────────────────

// Step 1: Inject the page-context interceptor as early as possible
const script = document.createElement('script');
script.src = chrome.runtime.getURL('injected.js');
script.onload = () => script.remove(); // Clean up the DOM after execution

// Append to <html> element directly (works even before <head> exists)
(document.head || document.documentElement).appendChild(script);

// Step 2: Listen for intercepted dataLayer pushes from the page context
window.addEventListener('message', (event: MessageEvent) => {
  // Security: only accept messages from the same window/frame
  if (event.source !== window) return;
  if (!event.data || event.data.type !== 'GTM_AUDITOR_PUSH') return;

  // Step 3: Relay to service worker
  chrome.runtime
    .sendMessage({
      type: 'DATALAYER_PUSH',
      payload: event.data.payload,
      timestamp: event.data.timestamp,
      url: event.data.url,
    })
    .catch(() => {
      // Service worker may not be ready on initial page load — safe to ignore
    });
});
