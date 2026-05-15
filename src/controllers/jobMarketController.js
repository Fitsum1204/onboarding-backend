import { prisma } from "../config/db.js";
import { sendSuccess, sendError, sendBadRequest } from "../utils/response.js";
import { analyzeJobWithAI, buildPortfolioRecommendations } from "../services/jobAnalysisService.js";
import { mergeAndDedupeJobs, scrapePlatformJobs } from "../services/jobScraperService.js";

const ALL_PLATFORMS = ["REMOTEOK", "ARBEITNOW"];
const ALL_CATEGORIES = ["FRONTEND", "BACKEND", "FULLSTACK", "DEVOPS"];

function parseList(value, fallback) {
  if (!value) return fallback;
  if (Array.isArray(value)) return value.map((v) => String(v).toUpperCase());
  return String(value)
    .split(",")
    .map((v) => v.trim().toUpperCase())
    .filter(Boolean);
}

async function getUserKnownSkills(userId) {
  const internProfile = await prisma.internProfile.findUnique({
    where: { userId },
    include: {
      track: {
        include: {
          techStackTemplate: true,
        },
      },
    },
  });

  const skills = [
    ...(internProfile?.track?.techStackTemplate?.technologies || []),
  ];

  return Array.from(new Set(skills));
}

export const triggerJobScrape = async (req, res) => {
  try {
    const userId = req.user.id;
    const platforms = parseList(req.body.platforms, ALL_PLATFORMS).filter((p) => ALL_PLATFORMS.includes(p));
    const categories = parseList(req.body.categories, ALL_CATEGORIES).filter((c) => ALL_CATEGORIES.includes(c));
    const limitPerPlatform = Number(req.body.limitPerPlatform || 10);

    if (platforms.length === 0 || categories.length === 0) {
      return sendBadRequest(res, "Valid platforms and categories are required");
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Clean up expired data
    await prisma.jobPosting.deleteMany({ where: { expiresAt: { lt: now } } });
    await prisma.portfolioRecommendation.deleteMany({ where: { expiresAt: { lt: now } } });

    const scrapeResults = [];
    for (const platform of platforms) {
      for (const category of categories) {
        try {
          const result = await scrapePlatformJobs({
            platform,
            category,
            limit: limitPerPlatform,
          });
          scrapeResults.push(result);
        } catch (platformError) {
          console.error(`Error scraping ${platform} ${category}:`, platformError.message);
          // Continue with other platforms if one fails
          scrapeResults.push({
            source: "error",
            jobs: [],
            reason: platformError.message || "Platform scraping failed",
            platform,
            category,
          });
        }
      }
    }

    const mergedJobs = mergeAndDedupeJobs(
      scrapeResults
        .filter((r) => r && Array.isArray(r.jobs))
        .flatMap((r) => r.jobs)
        .filter(Boolean)
    );

    if (mergedJobs.length === 0) {
      return sendSuccess(res, {
        platforms,
        categories,
        scrapedCount: 0,
        recommendationCount: 0,
        scrapeSources: scrapeResults.map((r) => r.source),
        scrapeDiagnostics: scrapeResults.map((r) => ({
          platform: r?.platform,
          category: r?.category,
          source: r?.source,
          reason: r?.reason,
          count: 0,
        })),
      }, "No jobs found for selected criteria");
    }

    const storedJobs = [];
    for (const job of mergedJobs) {
      try {
        const saved = await prisma.jobPosting.upsert({
          where: {
            platform_externalId: {
              platform: job.platform,
              externalId: job.externalId,
            },
          },
          create: {
            ...job,
            publishedAt: now,
            scrapedAt: now,
            expiresAt,
          },
          update: {
            title: job.title,
            description: job.description,
            jobUrl: job.jobUrl,
            budget: job.budget,
            experienceLevel: job.experienceLevel,
            category: job.category,
            skills: job.skills,
            scrapedAt: now,
            expiresAt,
          },
        });
        storedJobs.push(saved);
      } catch (jobError) {
        console.error(`Error storing job ${job.externalId}:`, jobError.message);
        // Continue processing other jobs if one fails
      }
    }

    const analyses = [];
    for (const job of storedJobs) {
      try {
        const analyzed = await analyzeJobWithAI(job);
        await prisma.jobAnalysis.create({
          data: {
            jobPostingId: job.id,
            keySkills: analyzed.keySkills,
            requiredExperience: analyzed.requiredExperience,
            trendSummary: analyzed.trendSummary,
            projectSuggestions: analyzed.projectSuggestions,
          },
        });
        analyses.push({ ...analyzed, jobId: job.id });
      } catch (analysisError) {
        console.error(`Error analyzing job ${job.id}:`, analysisError.message);
        // Continue with other jobs if analysis fails
      }
    }

    const userSkills = await getUserKnownSkills(userId);
    const recommendations = [];
    try {
      const recs = await buildPortfolioRecommendations({
        analyses,
        userSkills,
        userId,
      });
      
      if (recs && recs.length > 0) {
        await prisma.portfolioRecommendation.createMany({
          data: recs.map((rec) => ({
            ...rec,
            sourceJobIds: storedJobs.map((job) => job.id).slice(0, 10),
            expiresAt,
          })),
        });
        recommendations.push(...recs);
      }
    } catch (recError) {
      console.error("Error building recommendations:", recError.message);
      // Continue even if recommendations fail
    }

    sendSuccess(res, {
      platforms,
      categories,
      scrapedCount: storedJobs.length,
      recommendationCount: recommendations.length,
      scrapeSources: scrapeResults.map((r) => r.source),
      scrapeDiagnostics: scrapeResults.map((r) => ({
        platform: r?.platform,
        category: r?.category,
        source: r?.source,
        reason: r?.reason,
        count: Array.isArray(r?.jobs) ? r.jobs.length : 0,
      })),
    }, "Job scraping and analysis completed");
  } catch (error) {
    console.error("Error scraping job market:", error);
    sendError(res, "Failed to scrape and analyze job market data. Please try again later.", 500);
  }
};

export const getJobMarketInsights = async (req, res) => {
  try {
    const now = new Date();

    const [recentJobs, latestAnalyses] = await Promise.all([
      prisma.jobPosting.findMany({
        where: { expiresAt: { gt: now } },
        orderBy: { scrapedAt: "desc" },
        take: 50,
      }),
      prisma.jobAnalysis.findMany({
        where: {
          jobPosting: {
            expiresAt: { gt: now },
          },
        },
        include: {
          jobPosting: true,
        },
        orderBy: { analyzedAt: "desc" },
        take: 50,
      }),
    ]);

    const skillCounts = latestAnalyses
      .flatMap((analysis) => analysis.keySkills || [])
      .reduce((acc, skill) => {
        acc[skill] = (acc[skill] || 0) + 1;
        return acc;
      }, {});

    const trendingSkills = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([skill, count]) => ({ skill, count }));

    sendSuccess(res, {
      jobs: recentJobs,
      trendingSkills,
      analyses: latestAnalyses,
    }, "Job market insights retrieved successfully");
  } catch (error) {
    console.error("Error fetching job market insights:", error);
    sendError(res, "Failed to fetch job market insights. Please try again.", 500);
  }
};

export const getPortfolioRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();

    const recommendations = await prisma.portfolioRecommendation.findMany({
      where: {
        userId,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    sendSuccess(res, recommendations, "Portfolio recommendations retrieved successfully");
  } catch (error) {
    console.error("Error fetching portfolio recommendations:", error);
    sendError(res, "Failed to fetch portfolio recommendations. Please try again.", 500);
  }
};
