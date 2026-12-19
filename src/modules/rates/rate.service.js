/**
 * Today's USD -> INR rate. Fetched from a public rates API and cached for an
 * hour; if the API is down we keep the last good rate, or the fallback from .env.
 */
const { rates } = require('../../config/env');

const CACHE_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 5000;

let cached = null; // { usdInr, fetchedAt, source }

async function fetchLiveRate() {
  const response = await fetch(rates.apiUrl, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Rate API answered ${response.status}`);
  const data = await response.json();
  const usdInr = Number(data?.rates?.INR);
  if (!Number.isFinite(usdInr) || usdInr <= 0) throw new Error('Rate API sent no INR rate');
  return usdInr;
}

/** { usdInr: 84.12, fetchedAt: Date, source: 'live' | 'cached' | 'fallback' } */
async function getUsdInrRate() {
  if (cached && Date.now() - cached.fetchedAt.getTime() < CACHE_MS) return cached;

  try {
    const usdInr = await fetchLiveRate();
    cached = { usdInr: Math.round(usdInr * 10000) / 10000, fetchedAt: new Date(), source: 'live' };
    return cached;
  } catch (error) {
    console.warn(`Exchange rate: ${error.message}`);
    if (cached) return { ...cached, source: 'cached' };
    return { usdInr: rates.usdInrFallback, fetchedAt: new Date(), source: 'fallback' };
  }
}

module.exports = { getUsdInrRate };
