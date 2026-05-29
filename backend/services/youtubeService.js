const { google } = require('googleapis');
const { YoutubeTranscript } = require('youtube-transcript');

const youtube = google.youtube({
  version: 'v3',
  auth: process.env.YOUTUBE_API_KEY,
});

async function getChannelVideos(channelId, maxResults = 10) {
  const response = await youtube.search.list({
    part: ['snippet'],
    channelId,
    maxResults,
    order: 'date',
    type: ['video'],
  });

  return response.data.items.map((item) => ({
    videoId: item.id.videoId,
    title: item.snippet.title,
    description: item.snippet.description,
    publishedAt: item.snippet.publishedAt,
    thumbnail: item.snippet.thumbnails?.medium?.url || null,
    channelTitle: item.snippet.channelTitle,
  }));
}

async function getTranscript(videoId) {
  const transcript = await YoutubeTranscript.fetchTranscript(videoId);
  return {
    videoId,
    transcript: transcript.map((entry) => ({
      text: entry.text,
      offset: entry.offset,
      duration: entry.duration,
    })),
    fullText: transcript.map((entry) => entry.text).join(' '),
  };
}

module.exports = { getChannelVideos, getTranscript };
