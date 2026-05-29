import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 30000,
});

export async function getQuote(ticker) {
  const { data } = await api.get(`/finance/quote/${ticker}`);
  return data;
}

export async function getAllNews() {
  const { data } = await api.get('/news/all');
  return data.articles;
}

export async function analyzeStock(ticker, videoId = null) {
  const { data } = await api.post('/ai/analyze', { ticker, videoId });
  return data;
}

export async function compareStocks(tickers) {
  const { data } = await api.post('/ai/compare', { tickers });
  return data;
}

export async function getHistory(ticker) {
  const { data } = await api.get(`/finance/history/${ticker}`);
  return data;
}

export async function getChannelVideos(channelId) {
  const { data } = await api.get(`/youtube/videos/${channelId}`);
  return data.videos;
}

export async function getTranscript(videoId) {
  const { data } = await api.get(`/youtube/transcript/${videoId}`);
  return data;
}
