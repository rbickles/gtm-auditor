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

// Step 2: Scan for server-side GTM container (GTM/gtag JS loaded from non-Google domain)
const GOOGLE_GTM_DOMAINS = ['googletagmanager.com', 'google-analytics.com'];
function scanForSgtmContainer() {
  try {
    const seen = new Set<string>();
    document.querySelectorAll<HTMLScriptElement>('script[src]').forEach((s) => {
      const src = s.src;
      if (!src || (!src.includes('gtm.js') && !src.includes('gtag/js'))) return;
      const hostname = new URL(src).hostname;
      if (GOOGLE_GTM_DOMAINS.some((d) => hostname.endsWith(d))) return;
      const origin = new URL(src).origin;
      if (seen.has(origin)) return;
      seen.add(origin);
      chrome.runtime.sendMessage({
        type: 'SGTM_DETECTED',
        containerUrl: origin,
        timestamp: Date.now(),
        url: window.location.href,
      }).catch(() => {});
    });
  } catch { /* ignore */ }
}
// Step 3: Scan inline scripts for pixel IDs and external scripts for pixel presence
const PIXEL_ID_PATTERNS: { name: string; inlineRegex: RegExp; srcPatterns?: string[]; srcIdRegex?: RegExp }[] = [
  { name: 'Meta (Facebook) Pixel',  inlineRegex: /fbq\s*\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/g,    srcPatterns: ['connect.facebook.net'],    srcIdRegex: /connect\.facebook\.net\/signals\/config\/(\d{10,20})/ },
  { name: 'TikTok Pixel',           inlineRegex: /ttq\.load\s*\(\s*['"]([A-Z0-9]{15,25})['"]/gi,           srcPatterns: ['analytics.tiktok.com'] },
  { name: 'Pinterest Tag',          inlineRegex: /pintrk\s*\(\s*['"]load['"]\s*,\s*['"](\w{10,20})['"]/g,  srcPatterns: ['ct.pinterest.com'] },
  { name: 'Snapchat Pixel',         inlineRegex: /snaptr\s*\(\s*['"]init['"]\s*,\s*['"]([A-Fa-f0-9-]{30,40})['"]/g, srcPatterns: ['tr.snapchat.com'] },
  { name: 'Twitter/X Pixel',        inlineRegex: /twq\s*\(\s*['"]init['"]\s*,\s*['"]([ot]\w{5,15})['"]/g,  srcPatterns: ['static.ads-twitter.com'] },
  { name: 'LinkedIn Insight Tag',   inlineRegex: /_linkedin_partner_id\s*=\s*['"]?(\d{6,12})['"]?/g,        srcPatterns: ['snap.licdn.com'] },
  { name: 'Reddit Pixel',           inlineRegex: /rdt\s*\(\s*['"]init['"]\s*,\s*['"](\w{10,30})['"]/g,      srcPatterns: ['alb.reddit.com'] },
  { name: 'Microsoft (Bing) UET',   inlineRegex: /uetq\.push.*?ti\s*:\s*['"](\d{5,12})['"]/g,               srcPatterns: ['bat.bing.com', 'bat.r.msn.com'] },
];

function scanForPixels() {
  try {
    const sent = new Map<string, string>(); // pixelName → best ID found

    // First pass: scan inline scripts for real IDs
    document.querySelectorAll<HTMLScriptElement>('script:not([src])').forEach((s) => {
      const text = s.textContent ?? '';
      for (const { name, inlineRegex } of PIXEL_ID_PATTERNS) {
        inlineRegex.lastIndex = 0;
        const match = inlineRegex.exec(text);
        if (match) sent.set(name, match[1]);
      }
    });

    // Second pass: external script srcs — try to extract ID from URL path, else use hostname as fallback
    document.querySelectorAll<HTMLScriptElement>('script[src]').forEach((s) => {
      const src = s.src;
      if (!src) return;
      for (const { name, srcPatterns, srcIdRegex } of PIXEL_ID_PATTERNS) {
        if (!srcPatterns?.some((p) => src.includes(p))) continue;
        if (srcIdRegex) {
          const m = srcIdRegex.exec(src);
          if (m) { sent.set(name, m[1]); continue; }
        }
        if (!sent.has(name)) sent.set(name, new URL(src).hostname);
      }
    });

    for (const [pixelName, pixelSrc] of sent.entries()) {
      chrome.runtime.sendMessage({
        type: 'PIXEL_DETECTED',
        pixelName,
        pixelSrc,
        timestamp: Date.now(),
        url: window.location.href,
      }).catch(() => {});
    }
  } catch { /* ignore */ }
}

function scanAll() {
  scanForSgtmContainer();
  scanForPixels();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', scanAll);
} else {
  scanAll();
}

// Step 3: Listen for intercepted dataLayer pushes from the page context
window.addEventListener('message', (event: MessageEvent) => {
  // Security: only accept messages from the same window/frame
  if (event.source !== window) return;
  if (!event.data || event.data.type !== 'GTM_AUDITOR_PUSH') return;

  // Step 3: Relay to service worker, with one retry if the SW is mid-restart
  const msg = {
    type: 'DATALAYER_PUSH',
    payload: event.data.payload,
    timestamp: event.data.timestamp,
    url: event.data.url,
  };
  chrome.runtime.sendMessage(msg).catch(() => {
    // SW may be restarting — retry once after it has had time to wake up
    setTimeout(() => {
      chrome.runtime.sendMessage(msg).catch(() => {});
    }, 700);
  });
});
