// Orchestrates the sentiment pipeline end to end. Run manually:
//   npm start   (from the pamwela-widget directory)
//
// Steps:
//   1. Load the feeds list
//   2. Fetch all feeds concurrently
//   3. Flatten into a single articles array
//   4. Score each article
//   5. Map each article to its topic(s)
//   6. Aggregate scores per topic
//   7. Extract top 5 trending terms per topic
//   8. Write sentiment-output.json
//   9. Log completion with timestamp

import { feeds } from './feeds.js';
import { ingestAll } from './ingest.js';
import { scoreAll } from './score.js';
import { mapToTopics } from './map.js';
import { buildOutput, writeOutput } from './output.js';

async function main() {
  // 1 + 2 + 3: load feeds, fetch concurrently, flatten.
  console.log(`[pipeline] Fetching ${feeds.length} feeds...`);
  const articles = await ingestAll(feeds);
  console.log(`[pipeline] Collected ${articles.length} articles.`);

  // 4: score.
  const scored = scoreAll(articles);

  // 5: map to topics (steps 6 + 7 happen inside buildOutput).
  const topicIndexMap = mapToTopics(scored);

  // 6 + 7: aggregate scores and trending terms into the output shape.
  const output = buildOutput(scored, topicIndexMap);

  // 8: write the JSON file.
  const path = await writeOutput(output);

  // 9: log completion with timestamp.
  console.log(`[pipeline] Wrote ${path}`);
  console.log(`[pipeline] Done at ${output.generated_at}`);
}

main().catch((err) => {
  console.error(`[pipeline] Fatal error: ${err.message}`);
  process.exitCode = 1;
});
