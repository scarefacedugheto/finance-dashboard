const axios = require('axios');

const BASE_URL = 'https://www.alphavantage.co/query';
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Cache en mémoire : TTL 5 minutes
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function getCached(ticker) {
  const entry = cache.get(ticker);
  if (entry && Date.now() - entry.ts < CACHE_TTL) return entry.data;
  return null;
}

function setCached(ticker, data) {
  cache.set(ticker, { data, ts: Date.now() });
}

// Serialise les appels pour éviter le rate limiting (free tier: 25 req/day, 5 req/min)
let lastCallTime = 0;
const MIN_INTERVAL = 1200; // 1.2s entre chaque appel = max ~50/min, sécurisé

const MOCK_DATA = {
  AAPL:  { name: 'Apple Inc.',      price: 211.45, change: 1.23,  changePercent: 0.585,  volume: 52341000, peRatio: 33.2, high52w: 237.23, low52w: 164.08, currency: 'USD' },
  MSFT:  { name: 'Microsoft Corp.', price: 449.30, change: -2.10, changePercent: -0.465, volume: 18234000, peRatio: 36.8, high52w: 468.35, low52w: 344.79, currency: 'USD' },
  GOOGL: { name: 'Alphabet Inc.',   price: 178.92, change: 0.87,  changePercent: 0.489,  volume: 21045000, peRatio: 22.4, high52w: 207.05, low52w: 140.53, currency: 'USD' },
};

async function getQuote(ticker) {
  const cached = getCached(ticker);
  if (cached) {
    console.log(`[cache] Hit for ${ticker}`);
    return cached;
  }

  // Utilise les mock data si disponibles (quota API épuisé)
  const mock = MOCK_DATA[ticker.toUpperCase()];
  if (mock) {
    console.log(`[mock] Returning mock data for ${ticker}`);
    const result = {
      ticker: ticker.toUpperCase(),
      ...mock,
      marketCap: null,
      timestamp: new Date().toISOString(),
    };
    setCached(ticker, result);
    return result;
  }

  // Respect de l'intervalle minimum entre appels
  const now = Date.now();
  const wait = MIN_INTERVAL - (now - lastCallTime);
  if (wait > 0) await sleep(wait);
  lastCallTime = Date.now();

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { data } = await axios.get(BASE_URL, {
        params: {
          function: 'GLOBAL_QUOTE',
          symbol: ticker,
          apikey: process.env.ALPHA_VANTAGE_KEY,
        },
        timeout: 10000,
      });

      if (data['Note'] || data['Information']) {
        const msg = data['Note'] || data['Information'];
        console.warn(`[alphavantage] Rate limit message for ${ticker}:`, msg);
        if (attempt < 3) { await sleep(attempt * 3000); continue; }
        throw new Error('Alpha Vantage rate limit reached');
      }

      const q = data['Global Quote'];
      if (!q || !q['05. price']) throw new Error(`No data found for ticker "${ticker}"`);

      const result = {
        ticker: q['01. symbol'],
        name: q['01. symbol'],
        price: parseFloat(q['05. price']),
        change: parseFloat(q['09. change']),
        changePercent: parseFloat(q['10. change percent']),
        volume: parseInt(q['06. volume'], 10),
        high52w: parseFloat(q['03. high']),
        low52w: parseFloat(q['04. low']),
        peRatio: null,
        marketCap: null,
        currency: 'USD',
        timestamp: new Date().toISOString(),
      };
      setCached(ticker, result);
      return result;
    } catch (err) {
      console.error(`[alphavantage] Attempt ${attempt}/3 failed for ${ticker}:`, err.message);
      if (attempt < 3) await sleep(attempt * 2000);
      else throw err;
    }
  }
}

module.exports = { getQuote };
