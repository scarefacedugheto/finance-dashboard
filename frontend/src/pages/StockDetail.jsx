import { useState, useEffect } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { getHistory } from '../api';

export default function StockDetail({ stock, onBack }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getHistory(stock.ticker)
      .then((data) => {
        if (!cancelled) {
          setHistory(data.history || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [stock.ticker]);

  const isPositive = stock.changePercent >= 0;

  // Show only every 5th date label on the X axis
  const xTickFormatter = (value, index) => (index % 5 === 0 ? value : '');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
        >
          <ArrowLeft size={16} />
          Retour
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
        {/* Title */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {stock.name || stock.ticker}
          </h1>
          <p className="text-lg text-gray-500 font-semibold mt-1">{stock.ticker}</p>
        </div>

        {/* Chart */}
        <div className="bg-white rounded-2xl shadow p-5 border border-gray-100">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
            Cours des 30 derniers jours
          </h2>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center">
              <div className="text-sm text-gray-400 animate-pulse">Chargement du graphique...</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={history} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <XAxis
                  dataKey="date"
                  tickFormatter={xTickFormatter}
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  formatter={(value) => [`$${value.toFixed(2)}`, 'Prix de clôture']}
                  labelFormatter={(label) => `Date : ${label}`}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="close"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Stock data grid */}
        <div className="bg-white rounded-2xl shadow p-5 border border-gray-100">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
            Données de marché
          </h2>
          <div className="flex items-end gap-3 mb-6">
            <span className="text-4xl font-bold text-gray-900">
              ${stock.price?.toFixed(2)}
            </span>
            <span className="text-sm text-gray-400 mb-1">{stock.currency || 'USD'}</span>
            <div className={`flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-lg mb-1 ${
              isPositive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
            }`}>
              {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {isPositive ? '+' : ''}{stock.changePercent?.toFixed(2)}%
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="text-xs font-medium text-gray-400 mb-1">Variation</div>
              <div className={`font-semibold ${isPositive ? 'text-green-600' : 'text-red-500'}`}>
                {isPositive ? '+' : ''}{stock.change?.toFixed(2)} USD
              </div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="text-xs font-medium text-gray-400 mb-1">Volume</div>
              <div className="font-semibold text-gray-700">
                {stock.volume ? (stock.volume / 1_000_000).toFixed(1) + 'M' : '—'}
              </div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="text-xs font-medium text-gray-400 mb-1">P/E Ratio</div>
              <div className="font-semibold text-gray-700">{stock.peRatio ?? '—'}</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="text-xs font-medium text-gray-400 mb-1">52W High</div>
              <div className="font-semibold text-gray-700">{stock.high52w?.toFixed(2) ?? '—'}</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="text-xs font-medium text-gray-400 mb-1">52W Low</div>
              <div className="font-semibold text-gray-700">{stock.low52w?.toFixed(2) ?? '—'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
