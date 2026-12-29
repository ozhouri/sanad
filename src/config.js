/**
 * One place for the few things that vary between runs.
 */
export const CONFIG = {
  baseUrl: process.env.NEBIUS_BASE_URL || 'https://api.tokenfactory.nebius.com/v1/',
  apiKey: process.env.NEBIUS_API_KEY || '',
  // Model roles. Each one does a job the others cannot.
  models: {
    vision: process.env.SANAD_VISION_MODEL || 'Qwen/Qwen3.8-27B',
    extract: process.env.SANAD_EXTRACT_MODEL || 'Qwen/Qwen3-30B-A3B-Instruct-2507',
    embed: process.env.SANAD_EMBED_MODEL || 'Qwen/Qwen3-Embedding-8B',
    // There is no separate rerank model in the catalogue today, so the check
    // pass uses the extraction model. See docs/idea.md.
  },
  port: Number(process.env.PORT || 3210),
  // When set, no network call is made and recorded responses are replayed.
  mockDir: process.env.SANAD_MOCK_DIR || '',
  // When set, every model response is written here so a run can be replayed.
  recordDir: process.env.SANAD_RECORD_DIR || '',
};

export function requireKey() {
  if (!CONFIG.apiKey) {
    throw new Error(
      'NEBIUS_API_KEY is not set. Create a key in Nebius Token Factory and export it, ' +
      'or run with SANAD_MOCK_DIR set to use the recorded responses.'
    );
  }
}
