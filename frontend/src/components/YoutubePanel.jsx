import { useState, useEffect } from 'react';
import { getChannelVideos } from '../api';
import { Youtube, Loader2 } from 'lucide-react';

export default function YoutubePanel({ onAnalyzeWithVideo, analyzingVideoId }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeVideoId, setActiveVideoId] = useState(null); // which video has the ticker form open
  const [tickerInputs, setTickerInputs] = useState({}); // videoId -> ticker string

  useEffect(() => {
    getChannelVideos('UCJtfma0mE_XrBAD9uakcjfA')
      .then(vids => { setVideos(vids.slice(0, 5)); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const isNew = (dateStr) => Date.now() - new Date(dateStr).getTime() < 48 * 60 * 60 * 1000;

  const handleToggleForm = (videoId) => {
    setActiveVideoId(prev => (prev === videoId ? null : videoId));
  };

  const handleTickerChange = (videoId, value) => {
    setTickerInputs(prev => ({ ...prev, [videoId]: value.toUpperCase() }));
  };

  const handleSubmit = (e, video) => {
    e.preventDefault();
    const ticker = (tickerInputs[video.videoId] || '').trim();
    if (!ticker) return;
    onAnalyzeWithVideo(ticker, video.videoId, video.title);
  };

  return (
    <div className="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100">
        <Youtube size={20} className="text-red-500" />
        <h2 className="text-sm font-bold text-gray-800">Chaîne Felix &amp; Friends</h2>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="flex flex-col divide-y divide-gray-50">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-start gap-3 px-5 py-4 animate-pulse">
              <div className="w-24 h-14 bg-gray-200 rounded-lg shrink-0" />
              <div className="flex-1 flex flex-col gap-2 pt-1">
                <div className="h-3 bg-gray-200 rounded w-full" />
                <div className="h-3 bg-gray-200 rounded w-4/5" />
                <div className="h-2.5 bg-gray-100 rounded w-1/3 mt-1" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Video list */}
      {!loading && videos.length > 0 && (
        <div className="flex flex-col divide-y divide-gray-50">
          {videos.map(v => (
            <div key={v.videoId} className="flex flex-col">
              {/* Video row */}
              <div className="flex items-start gap-3 px-5 py-4">
                {/* Thumbnail */}
                <div className="w-24 h-14 rounded-lg overflow-hidden shrink-0 bg-gray-200">
                  {v.thumbnail ? (
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-200" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start gap-1.5">
                    <p className="text-xs font-semibold text-gray-800 line-clamp-2 leading-tight flex-1">
                      {v.title}
                    </p>
                    {isNew(v.publishedAt) && (
                      <span className="shrink-0 text-[10px] font-bold bg-red-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wide">
                        Nouveau
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400">
                    {new Date(v.publishedAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  <button
                    onClick={() => handleToggleForm(v.videoId)}
                    disabled={analyzingVideoId === v.videoId}
                    className="mt-1 self-start flex items-center gap-1.5 text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 disabled:bg-gray-100 text-indigo-600 disabled:text-gray-400 px-2.5 py-1.5 rounded-lg transition-colors"
                  >
                    {analyzingVideoId === v.videoId ? (
                      <>
                        <Loader2 size={11} className="animate-spin" />
                        Analyse en cours...
                      </>
                    ) : (
                      <>
                        Analyser avec Claude
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Inline ticker form */}
              {activeVideoId === v.videoId && analyzingVideoId !== v.videoId && (
                <form
                  onSubmit={(e) => handleSubmit(e, v)}
                  className="flex items-center gap-2 px-5 pb-4"
                >
                  <input
                    type="text"
                    value={tickerInputs[v.videoId] || ''}
                    onChange={(e) => handleTickerChange(v.videoId, e.target.value)}
                    placeholder="Ex: AAPL"
                    maxLength={10}
                    autoFocus
                    className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 w-32 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent uppercase placeholder:normal-case"
                  />
                  <button
                    type="submit"
                    disabled={!(tickerInputs[v.videoId] || '').trim()}
                    className="text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Lancer l'analyse
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && videos.length === 0 && (
        <div className="px-5 py-8 text-center text-sm text-gray-400">
          Aucune vidéo disponible pour le moment.
        </div>
      )}
    </div>
  );
}
