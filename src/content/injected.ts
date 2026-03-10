// ─────────────────────────────────────────────────────────────────────────────
// injected.ts — runs in the PAGE's JavaScript context (not the content script
// sandbox). Injected via a <script> tag by content-script.ts.
//
// Responsibilities:
//   1. Intercept window.dataLayer.push() calls BEFORE GTM processes them
//   2. Forward each push to the content script via window.postMessage
//   3. Never break the host page — all errors are silently swallowed
// ─────────────────────────────────────────────────────────────────────────────

(function () {
  const MARKER = '__gtm_auditor_v1__';

  // Guard against double-injection
  if ((window as any)[MARKER]) return;
  (window as any)[MARKER] = true;

  function sendToExtension(payload: unknown) {
    try {
      // Deep clone via JSON to strip non-serializable values (functions, etc.)
      // and avoid sending live references
      const serialized = JSON.parse(JSON.stringify(payload));
      window.postMessage(
        {
          type: 'GTM_AUDITOR_PUSH',
          payload: serialized,
          timestamp: Date.now(),
          url: window.location.href,
        },
        '*' // Any origin — content script filters by event.source
      );
    } catch {
      // Non-serializable payload — skip silently
    }
  }

  function installProxy(dataLayer: unknown[]) {
    const originalPush = Array.prototype.push;

    // We use a Proxy on the array so we also catch any future GTM overrides
    const handler: ProxyHandler<unknown[]> = {
      get(target, prop, receiver) {
        if (prop === 'push') {
          return function (...args: unknown[]) {
            // Intercept each argument
            for (const arg of args) {
              sendToExtension(arg);
            }
            // Call the real push (may be GTM's own overridden version)
            return originalPush.apply(target, args);
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    };

    return new Proxy(dataLayer, handler);
  }

  try {
    // Ensure dataLayer exists (we may beat GTM to initialization)
    const existing: unknown[] = (window as any).dataLayer || [];

    // Replay any pushes that already happened before we loaded
    // (these are already in the array but GTM may not have processed them yet)
    for (const item of existing) {
      sendToExtension(item);
    }

    // Replace with proxied version
    (window as any).dataLayer = installProxy(existing);
  } catch {
    // Proxy installation failed — degrade gracefully, extension won't capture events
  }
})();
