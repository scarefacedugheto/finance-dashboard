require('dotenv').config();
const express = require('express');
const cors = require('cors');

const financeRoutes = require('./routes/finance');
const newsRoutes = require('./routes/news');
const youtubeRoutes = require('./routes/youtube');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://finance-dashboard-olive-pi.vercel.app',
    /\.vercel\.app$/,
  ],
  methods: ['GET', 'POST'],
}));

app.use(express.json());

app.use('/api/finance', financeRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/youtube', youtubeRoutes);
app.use('/api/ai', aiRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
