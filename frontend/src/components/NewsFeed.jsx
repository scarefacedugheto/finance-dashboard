import { Newspaper, ExternalLink } from 'lucide-react';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `il y a ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours}h`;
  return `il y a ${Math.floor(hours / 24)}j`;
}

const SOURCE_COLORS = {
  'Bloomberg': 'bg-black text-white',
  'Investing.com': 'bg-orange-500 text-white',
  'Le Monde Économie': 'bg-blue-700 text-white',
  'France24': 'bg-red-600 text-white',
};

export default function NewsFeed({ articles, loading }) {
  return (
    <div className="bg-white rounded-2xl shadow border border-gray-100 flex flex-col h-full">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
        <Newspaper size={18} className="text-indigo-600" />
        <h2 className="font-bold text-gray-800">Actualités</h2>
        {articles?.length > 0 && (
          <span className="ml-auto text-xs text-gray-400">{articles.length} articles</span>
        )}
      </div>

      <div className="overflow-y-auto flex-1 divide-y divide-gray-50">
        {loading && (
          <div className="p-5 text-sm text-gray-400 text-center">Chargement...</div>
        )}
        {!loading && (!articles || articles.length === 0) && (
          <div className="p-5 text-sm text-gray-400 text-center">Aucune actualité</div>
        )}
        {articles?.map((article, i) => (
          <a
            key={i}
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col gap-1.5 px-5 py-3.5 hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${SOURCE_COLORS[article.source] || 'bg-gray-200 text-gray-700'}`}>
                {article.source}
              </span>
              <span className="text-[11px] text-gray-400 ml-auto">{timeAgo(article.pubDate)}</span>
              <ExternalLink size={11} className="text-gray-300 group-hover:text-indigo-400 transition-colors" />
            </div>
            <p className="text-sm text-gray-700 font-medium leading-snug line-clamp-2">
              {article.title}
            </p>
          </a>
        ))}
      </div>
    </div>
  );
}
