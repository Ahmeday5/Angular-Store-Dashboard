interface ScriptUrlPolicy {
  createScriptURL(url: string): string;
}

declare global {
  interface Window {
    /** Not in every browser, nor in TypeScript yet. */
    trustedTypes?: {
      createPolicy(name: string, rules: ScriptUrlPolicy): ScriptUrlPolicy;
    };
  }
}

const WORKER = '/ngsw-worker.js';

/**
 * Starts the worker that keeps a copy of the site, so it opens quickly and without a connection.
 * The build writes it, and `ngsw-config.json` says what it keeps.
 */
export function registerWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  // The security policy only lets scripts start from an address approved here.
  const policy = window.trustedTypes?.createPolicy('halden#worker', {
    createScriptURL: () => WORKER,
  });
  // After everything the page itself needs.
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(policy?.createScriptURL(WORKER) ?? WORKER)
      // The site works the same without it.
      .catch((error: unknown) => console.warn('The offline copy is not available', error));
  });
}
