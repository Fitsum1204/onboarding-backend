import {
  DEFAULT_LIMIT_PER_PLATFORM,
  inferSkills,
  makeExternalId,
  matchesCategory,
  normalizeAbsoluteUrl,
  stripHtml,
  withRetry,
} from "./helpers.js";
import { logger } from "../utils/logger.js";

const ARBEITNOW_API_URL = "https://arbeitnow.com/api/job-board-api";

export async function fetchArbeitnowJobs({ category = "FULLSTACK", limit = DEFAULT_LIMIT_PER_PLATFORM }) {
  try {
    const response = await withRetry(async () => {
      const res = await fetch(ARBEITNOW_API_URL, {
        headers: {
          Accept: "application/json",
          "User-Agent": "intern-onboarding-job-aggregator/1.0",
        },
      });

      if (!res.ok) {
        throw new Error(`arbeitnow_http_${res.status}`);
      }

      return res;
    }, 2, 800);

    const payload = await response.json();
    const rows = Array.isArray(payload?.data) ? payload.data : [];

    const jobs = rows
      .map((item) => {
        const jobUrl = normalizeAbsoluteUrl("https://arbeitnow.com", item.url || "");
        const title = String(item.title || "").trim();
        const description = stripHtml(item.description || "");
        const tags = Array.isArray(item.tags) ? item.tags : [];
        const jobTypes = Array.isArray(item.job_types) ? item.job_types : [];
        const searchable = `${title} ${description} ${tags.join(" ")} ${jobTypes.join(" ")}`;

        if (!title || !jobUrl || !matchesCategory(searchable, category)) {
          return null;
        }

        return {
          platform: "ARBEITNOW",
          externalId: makeExternalId("ARBEITNOW", jobUrl),
          title,
          description,
          jobUrl,
          budget: null,
          experienceLevel: null,
          category,
          skills: inferSkills(searchable),
        };
      })
      .filter(Boolean)
      .slice(0, limit);

    return {
      jobs,
      reason: jobs.length > 0 ? "ok" : "no_jobs_found",
    };
  } catch (error) {
    logger.error("Arbeitnow API fetch failed", { message: error.message });
    return {
      jobs: [],
      reason: "api_request_failed",
    };
  }
}
