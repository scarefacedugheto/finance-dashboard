const express = require('express');
const router = express.Router();
const { getQuote } = require('../services/yahooFinance');

router.get('/quote/:ticker', async (req, res) => {
  const { ticker } = req.params;

  console.log('Fetching ticker:', ticker);
  if (!ticker || ticker.trim() === '') {
    return res.status(400).json({ error: 'Ticker symbol is required' });
  }

  try {
    const data = await getQuote(ticker.toUpperCase());
    res.json(data);
  } catch (err) {
    const isRateLimit = err.message?.includes('429') || err.message?.toLowerCase().includes('too many requests');
    if (isRateLimit) {
      console.warn(`[finance] Rate limit hit for ${ticker}, retrying in 2s...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
      try {
        const data = await getQuote(ticker.toUpperCase());
        return res.json(data);
      } catch (retryErr) {
        console.error(`[finance] Retry failed for ${ticker}:`, retryErr.message);
        return res.status(429).json({ error: 'Rate limit exceeded', details: retryErr.message });
      }
    }
    console.error(`[finance] Error fetching quote for ${ticker}:`, err.message);
    res.status(404).json({ error: `Could not fetch quote for "${ticker}"`, details: err.message });
  }
});

router.get('/history/:ticker', async (req, res) => {
  const { ticker } = req.params;
  try {
    // Return 30 days of mock OHLC data since Alpha Vantage free tier is limited
    // Generate realistic-looking data based on current price
    const basePrice = { AAPL: 211.45, MSFT: 449.30, GOOGL: 178.92 }[ticker] || 100;
    const history = [];
    const now = Date.now();
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now - i * 24 * 60 * 60 * 1000);
      const variation = (Math.random() - 0.48) * basePrice * 0.02;
      const close = parseFloat((basePrice + variation * (30 - i)).toFixed(2));
      history.push({
        date: date.toISOString().split('T')[0],
        close,
        open: parseFloat((close * (1 - Math.random() * 0.01)).toFixed(2)),
        high: parseFloat((close * (1 + Math.random() * 0.015)).toFixed(2)),
        low: parseFloat((close * (1 - Math.random() * 0.015)).toFixed(2)),
        volume: Math.floor(15000000 + Math.random() * 40000000),
      });
    }
    res.json({ ticker, history });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history', details: err.message });
  }
});

module.exports = router;
