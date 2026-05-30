// Aggregates scored articles per topic and writes sentiment-output.json.
//
// Per topic it computes:
//   - article_count
//   - sentiment percentages (positive/negative/neutral, 0-100)
//   - top 5 trending terms (stopwords excluded)
//   - sentiment_direction (rising | falling | stable), derived within this run
//   - last article title + url (most recent by date)
//
// Topics with zero matching articles are still included, with article_count 0.

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { stopwords } from './topics.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = join(__dirname, '..', 'sentiment-output.json');

// Difference in average sentiment between recent and older halves needed to
// call a direction; anything inside this band is "stable".
const DIRECTION_BAND = 0.5;

// Convert a parsed date string to a numeric timestamp, or 0 if missing/invalid.
function timeOf(article) {
  if (!article.date) return 0;
  const t = Date.parse(article.date);
  return Number.isNaN(t) ? 0 : t;
}

// Compute the three sentiment percentages for a set of articles.
function sentimentPercentages(articles) {
  if (articles.length === 0) {
    return { positive: 0, negative: 0, neutral: 0 };
  }

  let positive = 0;
  let negative = 0;
  let neutral = 0;
  for (const a of articles) {
    if (a.label === 'positive') positive += 1;
    else if (a.label === 'negative') negative += 1;
    else neutral += 1;
  }

  const total = articles.length;
  return {
    positive: Math.round((positive / total) * 100),
    negative: Math.round((negative / total) * 100),
    neutral: Math.round((neutral / total) * 100),
  };
}

// Extract the top 5 trending terms across a set of articles.
function trendingTerms(articles) {
  const counts = new Map();

  for (const a of articles) {
    const text = `${a.title} ${a.content}`
      .replace(/<[^>]*>/g, ' ') // strip HTML
      .toLowerCase();

    // Keep word-like tokens of 3+ letters.
    const tokens = text.match(/[a-z]{3,}/g) || [];
    for (const token of tokens) {
      if (stopwords.has(token)) continue;
      counts.set(token, (counts.get(token) || 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([term]) => term);
}

// Derive a within-run direction by comparing the recent half of the topic's
// articles against the older half. Needs at least 2 articles to be meaningful.
function sentimentDirection(articles) {
  if (articles.length < 2) return 'stable';

  const ordered = [...articles].sort((a, b) => timeOf(a) - timeOf(b));
  const mid = Math.floor(ordered.length / 2);
  const older = ordered.slice(0, mid);
  const recent = ordered.slice(mid);

  const avg = (list) =>
    list.length === 0 ? 0 : list.reduce((sum, a) => sum + a.score, 0) / list.length;

  const diff = avg(recent) - avg(older);
  if (diff > DIRECTION_BAND) return 'rising';
  if (diff < -DIRECTION_BAND) return 'falling';
  return 'stable';
}

// Find the most recent article (by date) for the topic's headline fields.
function lastArticle(articles) {
  if (articles.length === 0) {
    return { title: '', url: '' };
  }
  let latest = articles[0];
  for (const a of articles) {
    if (timeOf(a) >= timeOf(latest)) latest = a;
  }
  return { title: latest.title, url: latest.url };
}

// Build the full output object from scored articles and the topic->indices map.
export function buildOutput(scoredArticles, topicIndexMap) {
  const topics = Object.entries(topicIndexMap).map(([name, indices]) => {
    const articles = indices.map((i) => scoredArticles[i]);
    const last = lastArticle(articles);

    return {
      name,
      article_count: articles.length,
      sentiment: sentimentPercentages(articles),
      trending_terms: trendingTerms(articles),
      sentiment_direction: sentimentDirection(articles),
      last_article_title: last.title,
      last_article_url: last.url,
    };
  });

  return {
    generated_at: new Date().toISOString(),
    topics,
  };
}

// Write the output object to sentiment-output.json. Returns the file path.
export async function writeOutput(output) {
  await writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  return OUTPUT_PATH;
}
