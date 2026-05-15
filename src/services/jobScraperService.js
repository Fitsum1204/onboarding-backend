import { aggregateJobs } from "./jobAggregator.js";
import { DEFAULT_LIMIT_PER_PLATFORM, dedupeJobsByKey } from "../scrapers/helpers.js";

export async function scrapePlatformJobs({ platform, category, limit = DEFAULT_LIMIT_PER_PLATFORM }) {
  const normalizedPlatform = String(platform || "").toUpperCase();
  const normalizedCategory = String(category || "FULLSTACK").toUpperCase();

  const result = await aggregateJobs({
    platforms: [normalizedPlatform],
    category: normalizedCategory,
    limit,
  });

  const platformMeta = result.byPlatform?.find((entry) => entry.platform === normalizedPlatform);
  const reason = platformMeta?.reason || "unknown";

  if (result.jobs.length > 0) {
    return {
      source: "live",
      jobs: result.jobs,
      reason,
      platform: normalizedPlatform,
      category: normalizedCategory,
    };
  }

  return {
    source: "empty",
    jobs: [],
    reason,
    platform: normalizedPlatform,
    category: normalizedCategory,
  };
}

export function mergeAndDedupeJobs(jobs) {
  return dedupeJobsByKey(jobs || []);
}
