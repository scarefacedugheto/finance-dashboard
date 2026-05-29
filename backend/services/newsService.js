const Parser = require('rss-parser');
const parser = new Parser({
  timeout: 10000,
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FinancialDashboard/1.0)' },
});

const RSS_FEEDS = [
  {
    name: 'Investing.com',
    url: 'https://www.investing.com/rss/news.rss',
  },
  {
    name: 'Le Monde Économie',
    url: 'https://www.lemonde.fr/economie/rss_full.xml',
  },
  {
    name: 'France24',
    url: 'https://www.france24.com/fr/rss',
  },
  {
    name: 'Bloomberg',
    url: 'https://feeds.bloomberg.com/markets/news.rss',
  },
];

async function fetchFeed(feed) {
  try {
    const result = await parser.parseURL(feed.url);
    return result.items.map((item) => ({
      source: feed.name,
      title: item.title || '',
      link: item.link || '',
      summary: item.contentSnippet || item.content || '',
      pubDate: item.pubDate || item.isoDate || null,
    }));
  } catch (err) {
    console.warn(`[newsService] Failed to fetch ${feed.name}: ${err.message}`);
    return [];
  }
}

async function getAllNews() {
  const results = await Promise.allSettled(RSS_FEEDS.map(fetchFeed));
  const articles = results
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value);

  articles.sort((a, b) => {
    const dateA = a.pubDate ? new Date(a.pubDate) : 0;
    const dateB = b.pubDate ? new Date(b.pubDate) : 0;
    return dateB - dateA;
  });

  return articles;
}

async function getNewsForTicker(ticker) {
  const keyword = ticker.toUpperCase();
  const all = await getAllNews();
  return all.filter(
    (article) =>
      article.title.toUpperCase().includes(keyword) ||
      article.summary.toUpperCase().includes(keyword)
  );
}

module.exports = { getAllNews, getNewsForTicker };
