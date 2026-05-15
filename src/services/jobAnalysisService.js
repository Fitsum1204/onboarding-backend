import OpenAI from "openai";

const COMMON_SKILLS = [
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Express",
  "PostgreSQL",
  "Prisma",
  "Docker",
  "Kubernetes",
  "AWS",
  "CI/CD",
  "Redis",
  "GraphQL",
];

function extractSkills(text) {
  const lower = String(text || "").toLowerCase();
  return COMMON_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
}

function inferExperience(text) {
  const lower = String(text || "").toLowerCase();
  if (lower.includes("senior") || lower.includes("5+") || lower.includes("lead")) return "advanced";
  if (lower.includes("junior") || lower.includes("entry") || lower.includes("0-1")) return "beginner";
  return "intermediate";
}

function buildRuleBasedAnalysis(job) {
  const combined = `${job.title} ${job.description}`;
  const keySkills = Array.from(new Set([...(job.skills || []), ...extractSkills(combined)]));
  const requiredExperience = inferExperience(combined);
  const trendSummary = `${job.platform} demand highlights ${keySkills.slice(0, 3).join(", ") || "core web development"} for ${job.category.toLowerCase()} roles.`;
  const projectSuggestions = [
    `Build a production-ready ${job.category.toLowerCase()} project using ${keySkills.slice(0, 2).join(" + ") || "modern web stack"}.`,
    `Create a portfolio case study that demonstrates ${requiredExperience} engineering skills and deployment readiness.`,
  ];

  return {
    keySkills,
    requiredExperience,
    trendSummary,
    projectSuggestions,
  };
}

export async function analyzeJobWithAI(job) {
  if (!process.env.OPENAI_API_KEY) {
    return buildRuleBasedAnalysis(job);
  }

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 30000, // 30 second timeout for job analysis
      maxRetries: 1,
    });
    
    const prompt = `Analyze this freelance job posting and return JSON only:
Title: ${job.title}
Description: ${job.description}
Platform: ${job.platform}
Category: ${job.category}

Return JSON with this exact shape:
{
  "keySkills": ["string"],
  "requiredExperience": "beginner|intermediate|advanced",
  "trendSummary": "string",
  "projectSuggestions": ["string", "string", "string"]
}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a technical career analyst. Extract realistic market requirements. Return valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
      max_tokens: 600,
      response_format: { type: "json_object" },
    });

    const parsed = JSON.parse(completion.choices[0].message.content || "{}");

    return {
      keySkills: Array.isArray(parsed.keySkills) ? parsed.keySkills : [],
      requiredExperience: parsed.requiredExperience || "intermediate",
      trendSummary: parsed.trendSummary || "Market trend summary unavailable.",
      projectSuggestions: Array.isArray(parsed.projectSuggestions) ? parsed.projectSuggestions : [],
    };
  } catch (error) {
    console.error("AI job analysis failed, using rule-based fallback:", error.message);
    // Fallback to rule-based analysis on API failure
    return buildRuleBasedAnalysis(job);
  }
}

function buildRuleBasedTargets(trendingSkills, missingSkills) {
  const top = trendingSkills.slice(0, 3).join(", ") || "modern web stack";
  const gap = missingSkills.slice(0, 2).join(" + ") || top;
  return [
    {
      title: `Full-Stack Portfolio App Using ${gap}`,
      description: `Build an end-to-end project with auth, dashboard analytics, and deployment that showcases ${gap} skills.`,
      difficulty: "intermediate",
      estimatedHours: 24,
    },
    {
      title: `Production API Service Covering ${trendingSkills[0] || "Core Stack"}`,
      description: `Create a robust API with validation, rate limiting, logging, and CI/CD to demonstrate production-readiness around ${top}.`,
      difficulty: "intermediate",
      estimatedHours: 18,
    },
    {
      title: `Frontend Performance Case Study With ${trendingSkills[1] || "Modern Tooling"}`,
      description: `Develop a modern frontend app and document measurable performance improvements relevant to ${top}.`,
      difficulty: "advanced",
      estimatedHours: 20,
    },
  ];
}

export async function buildPortfolioRecommendations({ analyses, userSkills, userId }) {
  const allSkills = analyses.flatMap((a) => a.keySkills || []);
  const skillFrequency = allSkills.reduce((acc, skill) => {
    acc[skill] = (acc[skill] || 0) + 1;
    return acc;
  }, {});

  const trendingSkills = Object.entries(skillFrequency)
    .sort((a, b) => b[1] - a[1])
    .map(([skill]) => skill)
    .slice(0, 8);

  const missingSkills = trendingSkills.filter(
    (skill) => !userSkills.map((s) => s.toLowerCase()).includes(skill.toLowerCase())
  );

  let targets;

  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const trendSummaries = analyses
        .map((a) => a.trendSummary).filter(Boolean).slice(0, 5).join(" ");
      const allSuggestions = analyses
        .flatMap((a) => a.projectSuggestions || []).slice(0, 10).join("; ");

      const prompt = `You are a freelance career coach. Based on the following job market analysis, generate exactly 3 portfolio project recommendations for a developer.

Trending skills: ${trendingSkills.join(", ")}
Skills the developer is missing: ${missingSkills.join(", ") || "none"}
Market trend summaries: ${trendSummaries || "N/A"}
Suggested project directions from job analysis: ${allSuggestions || "N/A"}

Return a JSON object with a "recommendations" key containing an array of exactly 3 objects:
{
  "recommendations": [
    {
      "title": "concise project title",
      "description": "2-3 sentence description of what to build and why it is valuable",
      "difficulty": "beginner|intermediate|advanced",
      "estimatedHours": <number>
    }
  ]
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are a technical career coach. Return valid JSON only." },
          { role: "user", content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 700,
        response_format: { type: "json_object" },
      });

      const parsed = JSON.parse(completion.choices[0].message.content || "{}");
      const arr = Array.isArray(parsed.recommendations) ? parsed.recommendations : null;

      if (arr && arr.length >= 3) {
        targets = arr.slice(0, 3).map((t) => ({
          title: t.title || "Portfolio Project",
          description: t.description || "",
          difficulty: ["beginner", "intermediate", "advanced"].includes(t.difficulty)
            ? t.difficulty
            : "intermediate",
          estimatedHours: typeof t.estimatedHours === "number" ? t.estimatedHours : 20,
        }));
      } else {
        targets = buildRuleBasedTargets(trendingSkills, missingSkills);
      }
    } catch (error) {
      console.error("AI portfolio recommendation generation failed:", error.message);
      targets = buildRuleBasedTargets(trendingSkills, missingSkills);
    }
  } else {
    targets = buildRuleBasedTargets(trendingSkills, missingSkills);
  }

  return targets.slice(0, 3).map((target, idx) => ({
    userId,
    title: target.title,
    description: target.description,
    difficulty: target.difficulty,
    estimatedHours: target.estimatedHours,
    technologies: missingSkills.slice(idx, idx + 4).length > 0 ? missingSkills.slice(idx, idx + 4) : trendingSkills.slice(0, 4),
    basedOnSkills: trendingSkills.slice(0, 5),
    missingSkills: missingSkills.slice(0, 6),
  }));
}
