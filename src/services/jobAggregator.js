import pLimit from "p-limit";
import { fetchRemoteOkJobs } from "../scrapers/remoteOkScraper.js";
import { fetchArbeitnowJobs } from "../scrapers/arbeitnowScraper.js";
import { dedupeJobsByKey } from "../scrapers/helpers.js";

const runWithLimit = pLimit(2);

const PLATFORM_HANDLERS = {
  REMOTEOK: fetchRemoteOkJobs,
  ARBEITNOW: fetchArbeitnowJobs,
};

export async function aggregateJobs({ platforms, category, limit = 20 }) {
  const selectedPlatforms = (platforms || ["REMOTEOK", "ARBEITNOW"]).map((p) => String(p).toUpperCase());

  const tasks = selectedPlatforms
    .filter((platform) => PLATFORM_HANDLERS[platform])
    .map((platform) =>
      runWithLimit(async () => {
        const response = await PLATFORM_HANDLERS[platform]({ category, limit });
        const jobs = Array.isArray(response) ? response : response?.jobs || [];
        const reason = Array.isArray(response) ? "unknown" : response?.reason || "unknown";
        return { platform, jobs, reason };
      })
    );

  const results = await Promise.all(tasks);
  const merged = dedupeJobsByKey(results.flatMap((entry) => entry.jobs));

  return {
    jobs: merged,
    byPlatform: results,
  };
}
