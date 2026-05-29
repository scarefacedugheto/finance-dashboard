import { useState } from 'react';
import { TrendingUp, TrendingDown, Brain, X } from 'lucide-react';
import { getChannelVideos } from '../api';

function computeScore(stock) {
  let score = 5;

  // Price within 15% of 52w low → +2 pts
  if (stock.price != null && stock.low52w != null && stock.price <= stock.low52w * 1.15) {
    score += 2;
  }

  // P/E ratio adjustments
  if (stock.peRatio != null) {
    if (stock.peRatio < 20) score += 2;
    else if (stock.peRatio <= 35) score += 1;
    else if (stock.peRatio > 50) score -= 1;
  }

  // Positive change → +1 pt
  if (stock.changePercent > 0) score += 1;

  // High volume → +1 pt
  if (stock.volume > 20_000_000) score += 1;

  // Clamp between 1 and 10
  return Math.max(1, Math.min(10, score));
}

export default function StockCard({ stock, onAnalyze, analyzing, onRemove, onSelect }) {
  const [videos, setVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showVideos, setShowVideos] = useState(false);

  const handleLoadVideos = async () => {
    if (showVideos) { setShowVideos(false); return; }
    setLoadingVideos(true);
    try {
      const vids = await getChannelVideos('UCJtfma0mE_XrBAD9uakcjfA');
      setVideos(vids.slice(0, 5));
      setShowVideos(true);
    } catch (err) {
      console.error('Failed to load videos:', err.message);
    }
    setLoadingVideos(false);
  };

  const isPositive = stock.changePercent >= 0;
  const score = computeScore(stock);
  const scoreBadgeCls =
    score >= 7
      ? 'bg-green-100 text-green-700'
      : score >= 4
      ? 'bg-orange-100 text-orange-700'
      : 'bg-red-100 text-red-600';

  return (
    <div className="bg-white rounded-2xl shadow p-5 flex flex-col gap-3 border border-gray-100 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <span
            className="text-xs font-semibold text-gray-400 uppercase tracking-widest cursor-pointer hover:text-indigo-600 transition-colors"
            onClick={() => onSelect && onSelect(stock)}
          >
            {stock.ticker}
          </span>
          <h3 className="text-sm font-bold text-gray-800 leading-tight mt-0.5 truncate max-w-[160px]">
            {stock.name || stock.ticker}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${scoreBadgeCls}`}>
            Score {score}/10
          </span>
          <div className={`flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-lg ${
            isPositive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
          }`}>
            {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {isPositive ? '+' : ''}{stock.changePercent?.toFixed(2)}%
          </div>
          {onRemove && (
            <button
              onClick={() => onRemove(stock.ticker)}
              title="Retirer de la watchlist"
              className="flex items-center justify-center w-6 h-6 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Price */}
      <div className="flex items-end gap-2">
        <span className="text-3xl font-bold text-gray-900">
          {stock.price?.toFixed(2)}
        </span>
        <span className="text-sm text-gray-400 mb-1">{stock.currency || 'USD'}</span>
        <span className={`text-sm mb-1 ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
          {isPositive ? '+' : ''}{stock.change?.toFixed(2)}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="font-medium text-gray-400 mb-0.5">Volume</div>
          <div className="font-semibold text-gray-700">
            {stock.volume ? (stock.volume / 1_000_000).toFixed(1) + 'M' : '—'}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="font-medium text-gray-400 mb-0.5">P/E</div>
          <div className="font-semibold text-gray-700">{stock.peRatio ?? '—'}</div>
        </div>
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="font-medium text-gray-400 mb-0.5">52W High</div>
          <div className="font-semibold text-gray-700">{stock.high52w?.toFixed(2) ?? '—'}</div>
        </div>
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="font-medium text-gray-400 mb-0.5">52W Low</div>
          <div className="font-semibold text-gray-700">{stock.low52w?.toFixed(2) ?? '—'}</div>
        </div>
      </div>

      {/* Analyze button */}
      <button
        onClick={() => onAnalyze(stock.ticker, selectedVideo?.videoId || null, selectedVideo?.title || null)}
        disabled={analyzing}
        className="mt-1 w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold py-2 rounded-xl transition-colors"
      >
        <Brain size={15} />
        {analyzing ? 'Analyse en cours...' : 'Analyser avec Claude'}
      </button>

      {/* Felix videos button */}
      <button
        onClick={handleLoadVideos}
        disabled={loadingVideos}
        className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 disabled:bg-gray-50 text-red-600 text-sm font-semibold py-2 rounded-xl transition-colors border border-red-100"
      >
        {loadingVideos ? 'Chargement...' : (showVideos ? '▲ Masquer vidéos' : '📺 Vidéos Felix')}
      </button>

      {/* Video list dropdown */}
      {showVideos && videos.length > 0 && (
        <div className="flex flex-col gap-1 mt-1">
          {videos.map(v => (
            <button
              key={v.videoId}
              onClick={() => setSelectedVideo(selectedVideo?.videoId === v.videoId ? null : v)}
              className={`text-left text-xs px-3 py-2 rounded-lg border transition-colors ${
                selectedVideo?.videoId === v.videoId
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="font-medium line-clamp-2">{v.title}</div>
              <div className="text-gray-400 mt-0.5">{new Date(v.publishedAt).toLocaleDateString('fr-FR')}</div>
            </button>
          ))}
          {selectedVideo && (
            <p className="text-xs text-indigo-600 font-medium px-1">✓ Vidéo sélectionnée pour l'analyse</p>
          )}
        </div>
      )}
    </div>
  );
}
