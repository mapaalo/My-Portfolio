// Fetches and parses RSS feeds into a flat array of normalized articles.
// Each feed is fetched with node-fetch and parsed with rss-parser.
// A failing feed is logged and skipped; it never rejects the whole run.

import fetch from 'node-fetch';
import Parser from 'rss-parser';

const parser = new Parser();

// Normalize a single rss-parser item into our internal article shape.
function normalizeItem(item, feedUrl) {
  // rss-parser exposes full content under several possible keys depending on
  // the feed. We prefer the richest text available and fall back gracefully.
  const content =
    item['content:encoded'] ||
    item.content ||
    item.contentSnippet ||
    item.summary ||
    '';

  return {
    title: item.title ? String(item.title).trim() : '',
    url: item.link ? String(item.link).trim() : '',
    content: typeof content === 'string' ? content.trim() : '',
    date: item.isoDate || item.pubDate || null,
    feed: feedUrl,
  };
}

// Fetch and parse one feed. Returns an array of normalized articles, or an
// empty array if the feed cannot be fetched or parsed.
async function ingestFeed(feedUrl) {
  try {
    const response = await fetch(feedUrl, {
      headers: { 'User-Agent': 'PaMwela-Widget/1.0 (+https://zambiapredict.example)' },
    });

    if (!response.ok) {
      console.warn(`[ingest] Skipping feed (HTTP ${response.status}): ${feedUrl}`);
      return [];
    }

    const xml = await response.text();
    const parsed = await parser.parseString(xml);
    const items = Array.isArray(parsed.items) ? parsed.items : [];
    return items.map((item) => normalizeItem(item, feedUrl));
  } catch (err) {
    console.warn(`[ingest] Skipping feed (error: ${err.message}): ${feedUrl}`);
    return [];
  }
}

// Fetch every feed concurrently and return a single flat array of articles.
export async function ingestAll(feedUrls) {
  const results = await Promise.all(feedUrls.map((url) => ingestFeed(url)));
  return results.flat();
}
