const express = require('express');
const router = express.Router();
const { getAllNews, getNewsForTicker } = require('../services/newsService');

router.get('/all', async (req, res) => {
  try {
    const articles = await getAllNews();
    res.json({ count: articles.length, articles });
  } catch (err) {
    console.error('[news] Error fetching all news:', err.message);
    res.status(500).json({ error: 'Failed to fetch news', details: err.message });
  }
});

router.get('/:ticker', async (req, res) => {
  const { ticker } = req.params;

  if (!ticker || ticker.trim() === '') {
    return res.status(400).json({ error: 'Ticker symbol is required' });
  }

  try {
    const articles = await getNewsForTicker(ticker.toUpperCase());
    res.json({ ticker: ticker.toUpperCase(), count: articles.length, articles });
  } catch (err) {
    console.error(`[news] Error fetching news for ${ticker}:`, err.message);
    res.status(500).json({ error: `Failed to fetch news for "${ticker}"`, details: err.message });
  }
});

module.exports = router;
