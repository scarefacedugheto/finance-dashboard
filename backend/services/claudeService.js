const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = 'claude-sonnet-4-5';

async function analyzeStock({ ticker, quoteData, transcript, newsSnippets }) {
  const prompt = `Tu es un analyste financier expert. Analyse ce titre boursier et réponds UNIQUEMENT en JSON valide, sans markdown, sans texte avant ou après.

TICKER: ${ticker}
DONNÉES DE MARCHÉ: ${JSON.stringify(quoteData, null, 2)}
ACTUALITÉS: ${newsSnippets?.length ? newsSnippets.slice(0, 5).map(n => `- ${n.title}`).join('\n') : 'Aucune'}
TRANSCRIPTION VIDÉO: ${transcript ? transcript.slice(0, 2000) : 'Aucune'}

Réponds avec ce JSON exact:
{
  "ticker": "${ticker}",
  "resume": "résumé de la situation en 2-3 phrases",
  "pointsPositifs": ["point 1", "point 2", "point 3"],
  "pointsVigilance": ["point 1", "point 2", "point 3"],
  "scoreOpportunite": 7,
  "critereEntree": {
    "prixActuel": ${quoteData?.price || 0},
    "prixCible": 0,
    "stopLoss": 0,
    "objectif": 0
  },
  "recommandation": "ACHETER",
  "raisonnement": "explication en 1-2 phrases"
}

Pour critereEntree: prixCible = prix actuel, stopLoss = prix actuel * 0.92 (-8%), objectif = prix actuel * 1.20 (+20%).
recommandation doit être exactement "ACHETER", "SURVEILLER" ou "ÉVITER".`;

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }],
  });

  const raw = message.content[0].text.trim();
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

async function compareStocks(stocksData) {
  const prompt = `Tu es un analyste financier expert. Compare ces actions et classe-les par opportunité d'investissement. Réponds UNIQUEMENT en JSON valide, sans markdown, sans texte avant ou après.

DONNÉES:
${stocksData.map(s => `${s.ticker}: prix=${s.quoteData?.price}, variation=${s.quoteData?.changePercent?.toFixed(2)}%`).join('\n')}

Réponds avec ce JSON exact:
{
  "classement": [
    {
      "rank": 1,
      "ticker": "AAPL",
      "score": 8,
      "recommandation": "ACHETER",
      "raison": "explication courte"
    }
  ],
  "synthese": "analyse globale du marché en 1-2 phrases"
}

Classe tous les tickers: ${stocksData.map(s => s.ticker).join(', ')}.
recommandation doit être "ACHETER", "SURVEILLER" ou "ÉVITER".`;

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }],
  });

  const raw = message.content[0].text.trim();
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

module.exports = { analyzeStock, compareStocks };
