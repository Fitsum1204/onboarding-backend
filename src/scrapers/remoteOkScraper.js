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

const REMOTE_OK_API_URL = "https://remoteok.com/api";

export async function fetchRemoteOkJobs({ category = "FULLSTACK", limit = DEFAULT_LIMIT_PER_PLATFORM }) {
  try {
    const response = await withRetry(async () => {
      const res = await fetch(REMOTE_OK_API_URL, {
        headers: {
          Accept: "application/json",
          "User-Agent": "intern-onboarding-job-aggregator/1.0",
        },
      });

      if (!res.ok) {
        throw new Error(`remoteok_http_${res.status}`);
      }

      return res;
    }, 2, 800);

    const payload = await response.json();
    if (!Array.isArray(payload)) {
      return { jobs: [], reason: "invalid_response_shape" };
    }

    const jobs = payload
      .filter((item) => item && typeof item === "object" && item.position)
      .map((item) => {
        const jobUrl = normalizeAbsoluteUrl("https://remoteok.com", item.url || item.apply_url || "");
        const title = String(item.position || "").trim();
        const description = stripHtml(item.description || item.company || "");
        const tags = Array.isArray(item.tags) ? item.tags : [];
        const searchable = `${title} ${description} ${tags.join(" ")}`;

        if (!title || !jobUrl || !matchesCategory(searchable, category)) {
          return null;
        }

        return {
          platform: "REMOTEOK",
          externalId: makeExternalId("REMOTEOK", jobUrl),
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
    logger.error("RemoteOK API fetch failed", { message: error.message });
    return {
      jobs: [],
      reason: "api_request_failed",
    };
  }
}
