import type { ExchangeRateState } from '../types/finance';

const FX_CACHE_KEY = 'wiyn_fx_myr_idr_v1';
export const DEFAULT_IDR_PER_MYR = 3850;

interface CachedFx {
  idrPerMyr: number;
  previousIdrPerMyr: number;
  lastUpdated: string;
  source: string;
}

export function getCachedExchangeRate(): ExchangeRateState {
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedFx;
      if (parsed && Number.isFinite(parsed.idrPerMyr) && parsed.idrPerMyr > 100) {
        const prev = Number.isFinite(parsed.previousIdrPerMyr) && parsed.previousIdrPerMyr > 100
          ? parsed.previousIdrPerMyr
          : parsed.idrPerMyr;
        const changePct = prev > 0 ? ((parsed.idrPerMyr - prev) / prev) * 100 : 0;
        return {
          idrPerMyr: parsed.idrPerMyr,
          previousIdrPerMyr: prev,
          changePct,
          lastUpdated: parsed.lastUpdated || new Date().toISOString(),
          source: parsed.source || 'Cached FX',
          loading: false,
        };
      }
    }
  } catch {
    // ignore storage read error
  }
  return {
    idrPerMyr: DEFAULT_IDR_PER_MYR,
    previousIdrPerMyr: DEFAULT_IDR_PER_MYR,
    changePct: 0,
    lastUpdated: new Date().toISOString(),
    source: 'Reference Rate',
    loading: false,
  };
}

function saveCachedRate(cache: CachedFx): void {
  try {
    localStorage.setItem(FX_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage write error
  }
}

export async function fetchLiveMyrToIdrRate(
  currentRate: number,
): Promise<ExchangeRateState> {
  const tryFetch = async (): Promise<{ rate: number; source: string }> => {
    // Primary: ExchangeRate-API Open Access
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/MYR', {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json()) as { rates?: { IDR?: number } };
        const idr = Number(json?.rates?.IDR);
        if (Number.isFinite(idr) && idr > 100) {
          return { rate: idr, source: 'ExchangeRate-API' };
        }
      }
    } catch {
      // fallback to next provider
    }

    // Secondary: Fawaz Ahmed Currency API (CDN)
    try {
      const res = await fetch(
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/myr.json',
        { cache: 'no-store' },
      );
      if (res.ok) {
        const json = (await res.json()) as { myr?: { idr?: number } };
        const idr = Number(json?.myr?.idr);
        if (Number.isFinite(idr) && idr > 100) {
          return { rate: idr, source: 'Currency-API' };
        }
      }
    } catch {
      // fallback to next provider
    }

    // Tertiary: Frankfurter ECB FX API
    const res = await fetch('https://api.frankfurter.app/latest?from=MYR&to=IDR', {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as { rates?: { IDR?: number } };
      const idr = Number(json?.rates?.IDR);
      if (Number.isFinite(idr) && idr > 100) {
        return { rate: idr, source: 'Frankfurter ECB' };
      }
    }

    throw new Error('Unable to reach live FX providers');
  };

  try {
    const { rate, source } = await tryFetch();
    const prev = currentRate > 100 ? currentRate : rate;
    const changePct = prev > 0 ? ((rate - prev) / prev) * 100 : 0;
    const nowIso = new Date().toISOString();

    saveCachedRate({
      idrPerMyr: rate,
      previousIdrPerMyr: prev,
      lastUpdated: nowIso,
      source,
    });

    return {
      idrPerMyr: rate,
      previousIdrPerMyr: prev,
      changePct,
      lastUpdated: nowIso,
      source,
      loading: false,
    };
  } catch {
    return {
      ...getCachedExchangeRate(),
      loading: false,
    };
  }
}
