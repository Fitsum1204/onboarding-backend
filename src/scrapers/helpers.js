import crypto from "crypto";

export const DEFAULT_LIMIT_PER_PLATFORM = 20;

export const SEARCH_QUERIES = {
  FRONTEND: "frontend react next typescript",
  BACKEND: "backend node express api",
  FULLSTACK: "full stack react node",
  DEVOPS: "devops docker kubernetes aws",
};

export const KEYWORD_SKILLS = {
  react: "React",
  next: "Next.js",
  typescript: "TypeScript",
  javascript: "JavaScript",
  node: "Node.js",
  express: "Express",
  prisma: "Prisma",
  postgres: "PostgreSQL",
  docker: "Docker",
  kubernetes: "Kubernetes",
  aws: "AWS",
  gcp: "GCP",
  azure: "Azure",
  ci: "CI/CD",
  redis: "Redis",
  graphql: "GraphQL",
};

export function inferSkills(text) {
  const normalized = String(text || "").toLowerCase();
  const skills = new Set();

  Object.entries(KEYWORD_SKILLS).forEach(([keyword, skill]) => {
    if (normalized.includes(keyword)) {
      skills.add(skill);
    }
  });

  return Array.from(skills);
}

export function makeExternalId(platform, url) {
  return crypto
    .createHash("sha256")
    .update(`${platform}:${url}`)
    .digest("hex")
    .slice(0, 24);
}

export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function normalizeAbsoluteUrl(baseUrl, inputUrl) {
  if (!inputUrl) return "";
  try {
    return new URL(inputUrl, baseUrl).toString();
  } catch {
    return "";
  }
}

export async function withRetry(fn, retries = 2, retryDelayMs = 800) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt === retries) break;
      await delay(retryDelayMs * (attempt + 1));
    }
  }

  throw lastError;
}

const CATEGORY_KEYWORDS = {
  FRONTEND: ["frontend", "react", "next", "vue", "angular", "ui", "css"],
  BACKEND: ["backend", "api", "server", "node", "python", "java", "golang", "database"],
  FULLSTACK: ["fullstack", "full stack", "frontend", "backend", "react", "node"],
  DEVOPS: ["devops", "sre", "kubernetes", "docker", "cloud", "aws", "gcp", "azure", "infra"],
};

export function matchesCategory(text, category) {
  const normalized = String(text || "").toLowerCase();
  const keywords = CATEGORY_KEYWORDS[String(category || "FULLSTACK").toUpperCase()] || CATEGORY_KEYWORDS.FULLSTACK;
  return keywords.some((keyword) => normalized.includes(keyword));
}

export function stripHtml(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function dedupeJobsByKey(jobs) {
  const map = new Map();
  jobs.forEach((job) => {
    map.set(`${job.platform}:${job.externalId}`, job);
  });
  return Array.from(map.values());
}
