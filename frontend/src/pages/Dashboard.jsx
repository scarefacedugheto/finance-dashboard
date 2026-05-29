import { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, TrendingUp, AlertTriangle, CheckCircle, XCircle, Plus, Printer } from 'lucide-react';
import StockCard from '../components/StockCard';
import StockDetail from './StockDetail';
import NewsFeed from '../components/NewsFeed';
import YoutubePanel from '../components/YoutubePanel';
import { getQuote, getAllNews, analyzeStock } from '../api';

const RECO_STYLE = {
  'ACHETER':    { icon: CheckCircle,   cls: 'bg-green-50 border-green-200 text-green-700' },
  'SURVEILLER': { icon: AlertTriangle, cls: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
  'ÉVITER':     { icon: XCircle,       cls: 'bg-red-50 border-red-200 text-red-600' },
};

const AUTO_REFRESH_INTERVAL = 60; // seconds

async function fetchSequential(tickers) {
  const results = [];
  for (const ticker of tickers) {
    try {
      const data = await getQuote(ticker);
      results.push(data);
    } catch (err) {
      console.error(`${ticker} failed:`, err.message);
    }
    await new Promise(r => setTimeout(r, 800));
  }
  return results;
}

export default function Dashboard() {
  const [watchlist, setWatchlist] = useState(() => {
    try {
      const saved = localStorage.getItem('watchlist');
      return saved ? JSON.parse(saved) : ['AAPL', 'MSFT', 'GOOGL'];
    } catch {
      return ['AAPL', 'MSFT', 'GOOGL'];
    }
  });

  const [stocks, setStocks]               = useState([]);
  const [news, setNews]                   = useState([]);
  const [loadingStocks, setLoadingStocks] = useState(true);
  const [loadingNews, setLoadingNews]     = useState(true);
  const [lastUpdate, setLastUpdate]       = useState(null);
  const [analyzingTicker, setAnalyzingTicker] = useState(null);
  const [analysis, setAnalysis]           = useState(null);
  const [analysisVideo, setAnalysisVideo]       = useState(null);
  const [analysisVideoTitle, setAnalysisVideoTitle] = useState(null);
  const [countdown, setCountdown]         = useState(AUTO_REFRESH_INTERVAL);
  const [newTicker, setNewTicker]         = useState('');
  const [selectedStock, setSelectedStock] = useState(null);
  const [analyzingVideoId, setAnalyzingVideoId] = useState(null);

  // Save watchlist to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('watchlist', JSON.stringify(watchlist));
    } catch {
      // ignore storage errors
    }
  }, [watchlist]);

  const fetchStocks = useCallback(async (list) => {
    setLoadingStocks(true);
    const results = await fetchSequential(list);
    setStocks(results);
    setLoadingStocks(false);
    setLastUpdate(new Date());
    setCountdown(AUTO_REFRESH_INTERVAL);
  }, []);

  const fetchNews = useCallback(async () => {
    setLoadingNews(true);
    try {
      const articles = await getAllNews();
      setNews(articles);
    } catch {
      setNews([]);
    }
    setLoadingNews(false);
  }, []);

  // Use a ref to always have latest watchlist in the interval callback
  const watchlistRef = useRef(watchlist);
  useEffect(() => {
    watchlistRef.current = watchlist;
  }, [watchlist]);

  // Initial load
  useEffect(() => {
    fetchStocks(watchlist);
    fetchNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-refresh every 60s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStocks(watchlistRef.current);
      fetchNews();
    }, AUTO_REFRESH_INTERVAL * 1000);
    return () => clearInterval(interval);
  }, [fetchStocks, fetchNews]);

  // Countdown ticker (updates every second)
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => (prev <= 1 ? AUTO_REFRESH_INTERVAL : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleManualRefresh = () => {
    fetchStocks(watchlist);
    fetchNews();
  };

  const handleAnalyzeWithVideo = async (ticker, videoId, videoTitle) => {
    setAnalyzingVideoId(videoId);
    setAnalysis(null);
    setAnalysisVideoTitle(videoTitle);
    try {
      const result = await analyzeStock(ticker.toUpperCase(), videoId);
      setAnalysis(result);
    } catch (err) {
      setAnalysis({ error: err.message });
    }
    setAnalyzingVideoId(null);
  };

  const handleAnalyze = async (ticker, videoId = null, videoTitle = null) => {
    setAnalyzingTicker(ticker);
    setAnalysis(null);
    setAnalysisVideo(videoId);
    setAnalysisVideoTitle(videoTitle);
    try {
      const result = await analyzeStock(ticker, videoId);
      setAnalysis(result);
    } catch (err) {
      setAnalysis({ error: err.message });
    }
    setAnalyzingTicker(null);
  };

  const handleAddTicker = (e) => {
    e.preventDefault();
    const ticker = newTicker.trim().toUpperCase();
    if (!ticker || watchlist.includes(ticker)) {
      setNewTicker('');
      return;
    }
    const updated = [...watchlist, ticker];
    setWatchlist(updated);
    setNewTicker('');
    // Fetch the newly added ticker immediately
    fetchStocks(updated);
  };

  const handleRemoveTicker = (ticker) => {
    const updated = watchlist.filter(t => t !== ticker);
    setWatchlist(updated);
    setStocks(prev => prev.filter(s => s.ticker !== ticker));
    if (analysis?.ticker === ticker) setAnalysis(null);
  };

  const RecoIcon = analysis?.recommandation ? RECO_STYLE[analysis.recommandation]?.icon : null;

  if (selectedStock) {
    return <StockDetail stock={selectedStock} onBack={() => setSelectedStock(null)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
        <TrendingUp className="text-indigo-600" size={24} />
        <h1 className="text-xl font-bold text-gray-900">Finance Dashboard</h1>
        <div className="ml-auto flex items-center gap-3">
          {lastUpdate && (
            <span className="text-xs text-gray-400">
              Mis à jour {lastUpdate.toLocaleTimeString('fr-FR')}
            </span>
          )}
          <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-2.5 py-1">
            Prochain refresh dans {countdown}s
          </span>
          <button
            onClick={handleManualRefresh}
            className="flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
          >
            <RefreshCw size={14} />
            Actualiser
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
        {/* Main */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Watchlist section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Watchlist</h2>
              {/* Add ticker form */}
              <form onSubmit={handleAddTicker} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTicker}
                  onChange={e => setNewTicker(e.target.value.toUpperCase())}
                  placeholder="Ex: TSLA"
                  maxLength={10}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 w-28 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent uppercase placeholder:normal-case"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 text-sm bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Plus size={14} />
                  Ajouter
                </button>
              </form>
            </div>

            {loadingStocks && stocks.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {watchlist.map(t => (
                  <div key={t} className="bg-white rounded-2xl shadow p-5 animate-pulse h-52" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {stocks.map(stock => (
                  <StockCard
                    key={stock.ticker}
                    stock={stock}
                    onAnalyze={handleAnalyze}
                    analyzing={analyzingTicker === stock.ticker}
                    onRemove={handleRemoveTicker}
                    onSelect={(s) => setSelectedStock(s)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* YouTube panel */}
          <YoutubePanel
            onAnalyzeWithVideo={handleAnalyzeWithVideo}
            analyzingVideoId={analyzingVideoId}
          />

          {/* Analysis panel */}
          {analysis && (
            <div className={`print-analysis rounded-2xl border p-5 ${
              analysis.error
                ? 'bg-red-50 border-red-200'
                : RECO_STYLE[analysis.recommandation]?.cls || 'bg-white border-gray-200'
            }`}>
              {analysis.error ? (
                <p className="text-red-600 text-sm">Erreur : {analysis.error}</p>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg">{analysis.ticker} — Analyse Claude</h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => window.print()}
                        className="flex items-center gap-1.5 text-sm border border-current px-3 py-1.5 rounded-lg opacity-70 hover:opacity-100 transition-opacity"
                      >
                        <Printer size={14} />
                        Exporter PDF
                      </button>
                      {RecoIcon && <RecoIcon size={20} />}
                      <span className={`font-bold text-base ${
                        analysis.recommandation === 'ACHETER'
                          ? 'text-green-700'
                          : analysis.recommandation === 'SURVEILLER'
                          ? 'text-yellow-700'
                          : 'text-red-600'
                      }`}>
                        {analysis.recommandation}
                      </span>
                      <span className="text-sm font-semibold opacity-70">Score {analysis.scoreOpportunite}/10</span>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed">{analysis.resume}</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider mb-1.5 opacity-60">Points positifs</p>
                      <ul className="text-sm space-y-1">
                        {analysis.pointsPositifs?.map((p, i) => <li key={i}>✓ {p}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider mb-1.5 opacity-60">Points de vigilance</p>
                      <ul className="text-sm space-y-1">
                        {analysis.pointsVigilance?.map((p, i) => <li key={i}>⚠ {p}</li>)}
                      </ul>
                    </div>
                  </div>
                  {analysis.critereEntree && (
                    <div className="flex gap-3 text-sm">
                      <div className="bg-white/50 rounded-lg px-3 py-2">
                        <div className="text-xs opacity-60 mb-0.5">Prix actuel</div>
                        <div className="font-bold">{analysis.critereEntree.prixActuel?.toFixed(2)}</div>
                      </div>
                      <div className="bg-white/50 rounded-lg px-3 py-2">
                        <div className="text-xs opacity-60 mb-0.5">Stop-loss −8%</div>
                        <div className="font-bold text-red-600">{analysis.critereEntree.stopLoss?.toFixed(2)}</div>
                      </div>
                      <div className="bg-white/50 rounded-lg px-3 py-2">
                        <div className="text-xs opacity-60 mb-0.5">Objectif +20%</div>
                        <div className="font-bold text-green-600">{analysis.critereEntree.objectif?.toFixed(2)}</div>
                      </div>
                    </div>
                  )}
                  {analysisVideoTitle && (
                    <p className="text-xs opacity-60 border-t border-current/20 pt-3 mt-1">
                      📺 Analyse basée sur : {analysisVideoTitle}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Disclaimer */}
          <p className="text-xs text-gray-400 text-center border-t border-gray-200 pt-4">
            Cette analyse est générée automatiquement à titre informatif. Elle ne constitue pas un conseil financier réglementé.
          </p>
        </div>

        {/* Sidebar news */}
        <aside className="w-80 shrink-0 h-[calc(100vh-120px)] sticky top-6">
          <NewsFeed articles={news} loading={loadingNews} />
        </aside>
      </div>
    </div>
  );
}
