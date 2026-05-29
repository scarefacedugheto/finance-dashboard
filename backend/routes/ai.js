const express = require('express');
const router = express.Router();
const { getQuote } = require('../services/yahooFinance');
const { getNewsForTicker } = require('../services/newsService');
const { getTranscript } = require('../services/youtubeService');
const { analyzeStock, compareStocks } = require('../services/claudeService');

// POST /api/ai/analyze
// Body: { ticker, videoId? }
router.post('/analyze', async (req, res) => {
  const { ticker, videoId } = req.body;

  if (!ticker) {
    return res.status(400).json({ error: 'ticker is required' });
  }

  try {
    const [quoteData, news] = await Promise.all([
      getQuote(ticker.toUpperCase()),
      getNewsForTicker(ticker.toUpperCase()),
    ]);

    let transcript = null;
    if (videoId) {
      try {
        const transcriptData = await getTranscript(videoId);
        transcript = transcriptData.fullText;
      } catch (err) {
        console.warn(`[ai] Could not fetch transcript for ${videoId}:`, err.message);
      }
    }

    const analysis = await analyzeStock({
      ticker: ticker.toUpperCase(),
      quoteData,
      transcript,
      newsSnippets: news,
    });

    res.json(analysis);
  } catch (err) {
    console.error(`[ai] Error analyzing ${ticker}:`, err.message);
    res.status(500).json({ error: 'Analysis failed', details: err.message });
  }
});

// POST /api/ai/compare
// Body: { tickers: ["AAPL", "MSFT", ...] }
router.post('/compare', async (req, res) => {
  const { tickers } = req.body;

  if (!tickers || !Array.isArray(tickers) || tickers.length < 2) {
    return res.status(400).json({ error: 'tickers must be an array of at least 2 symbols' });
  }

  try {
    const stocksData = await Promise.all(
      tickers.map(async (ticker) => {
        try {
          const quoteData = await getQuote(ticker.toUpperCase());
          return { ticker: ticker.toUpperCase(), quoteData };
        } catch (err) {
          return { ticker: ticker.toUpperCase(), quoteData: null };
        }
      })
    );

    const comparison = await compareStocks(stocksData);
    res.json(comparison);
  } catch (err) {
    console.error('[ai] Error comparing stocks:', err.message);
    res.status(500).json({ error: 'Comparison failed', details: err.message });
  }
});

module.exports = router;
