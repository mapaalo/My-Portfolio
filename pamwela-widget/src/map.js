// Maps each scored article to one or more topics by keyword matching.
// An article may match several topics. To avoid duplicating article objects,
// topics hold *indices* that reference the shared scored-articles array.

import { topics as topicMap } from './topics.js';

// Build the searchable text for an article (title + content), lowercased once.
function searchableText(article) {
  return `${article.title} ${article.content}`.toLowerCase();
}

// Returns an object: { [topicName]: number[] } where each number is an index
// into the supplied `articles` array. Every topic key is always present, even
// if its index list is empty (zero matches).
export function mapToTopics(articles) {
  const result = {};
  const lowerKeywords = {};

  // Pre-lowercase keywords once and seed every topic with an empty list.
  for (const [name, keywords] of Object.entries(topicMap)) {
    result[name] = [];
    lowerKeywords[name] = keywords.map((k) => k.toLowerCase());
  }

  articles.forEach((article, index) => {
    const text = searchableText(article);
    for (const [name, keywords] of Object.entries(lowerKeywords)) {
      const matches = keywords.some((kw) => text.includes(kw));
      if (matches) {
        result[name].push(index);
      }
    }
  });

  return result;
}
