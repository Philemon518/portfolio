/** Shared GLB URLs — keep cache-bust in sync with GarageScene useGLTF paths. */
export const PORTFOLIO_MODEL_URLS = {
  arcReactor: '/models/optimized/arc_reactor.glb?v=tour-20261117',
  coffee: '/models/optimized/coffee_machine.glb?v=tour-20261117',
  macbook: '/models/optimized/macbook_air_m4.glb?v=tour-20261117',
  crv: '/models/optimized/honda_cr-v.glb?v=tour-20261117',
} as const;

const PRIORITY_MODELS = [
  PORTFOLIO_MODEL_URLS.arcReactor,
  PORTFOLIO_MODEL_URLS.coffee,
  PORTFOLIO_MODEL_URLS.macbook,
] as const;

let crvPreloadScheduled = false;
let crvPreloadFn: (() => void) | null = null;

function warmModelUrl(url: string) {
  if (typeof fetch === 'undefined') {
    return;
  }
  void fetch(url, { cache: 'force-cache' }).catch(() => {
    // Best-effort warm cache for useGLTF; ignore offline / blocked requests.
  });
}

/** Warm the smaller Hand Control models first; defer the 25 MB CR-V. */
export function preloadPortfolioModels() {
  for (const url of PRIORITY_MODELS) {
    warmModelUrl(url);
  }
  scheduleCrVModelPreload(warmModelUrl);
}

/** Register drei's useGLTF.preload for the CR-V after smaller models have a head start. */
export function scheduleCrVModelPreload(preloadFn: (url: string) => void) {
  if (crvPreloadScheduled) {
    return;
  }
  crvPreloadScheduled = true;
  crvPreloadFn = () => preloadFn(PORTFOLIO_MODEL_URLS.crv);

  const run = () => crvPreloadFn?.();

  if (typeof window === 'undefined') {
    return;
  }

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2500 });
    return;
  }

  globalThis.setTimeout(run, 400);
}
