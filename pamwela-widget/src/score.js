// Runs sentiment scoring on each article using the 'sentiment' package.
// Adds a sentiment label: 'positive' | 'negative' | 'neutral'.
// Articles with no content are skipped for scoring and counted as 'neutral'.

import Sentiment from 'sentiment';

const sentiment = new Sentiment();

// Strip HTML tags so the scorer reads words, not markup.
function stripHtml(text) {
  return text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

// Classify a single article. Returns the article with `score` (raw numeric
// comparative-friendly score) and `label` fields added.
function scoreArticle(article) {
  const hasContent = typeof article.content === 'string' && article.content.trim().length > 0;

  if (!hasContent) {
    return { ...article, score: 0, label: 'neutral' };
  }

  const clean = stripHtml(article.content);
  const result = sentiment.analyze(clean);
  const value = result.score;

  let label = 'neutral';
  if (value > 0) label = 'positive';
  else if (value < 0) label = 'negative';

  return { ...article, score: value, label };
}

// Score every article in the array.
export function scoreAll(articles) {
  return articles.map(scoreArticle);
}
