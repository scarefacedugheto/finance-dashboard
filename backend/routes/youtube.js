const express = require('express');
const router = express.Router();
const { getChannelVideos, getTranscript } = require('../services/youtubeService');

router.get('/videos/:channelId', async (req, res) => {
  const { channelId } = req.params;
  const maxResults = parseInt(req.query.maxResults) || 10;

  try {
    const videos = await getChannelVideos(channelId, maxResults);
    res.json({ channelId, count: videos.length, videos });
  } catch (err) {
    console.error(`[youtube] Error fetching videos for ${channelId}:`, err.message);
    res.status(500).json({ error: 'Failed to fetch videos', details: err.message });
  }
});

router.get('/transcript/:videoId', async (req, res) => {
  const { videoId } = req.params;

  try {
    const data = await getTranscript(videoId);
    res.json(data);
  } catch (err) {
    console.error(`[youtube] Error fetching transcript for ${videoId}:`, err.message);
    res.status(500).json({ error: 'Failed to fetch transcript', details: err.message });
  }
});

module.exports = router;
