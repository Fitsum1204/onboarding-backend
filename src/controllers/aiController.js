import OpenAI from "openai";
import { sendSuccess, sendBadRequest, sendError, sendNotFound } from "../utils/response.js";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 60000, // 60 second timeout for API calls
  maxRetries: 2,
});

// Code Review and Feedback
export const reviewCode = async (req, res) => {
  try {
    const { code, language } = req.body;

    if (!code) {
      return sendBadRequest(res, "Code is required");
    }

    const prompt = `Review the following ${language || "code"} and provide:
1. Code quality assessment (1-10)
2. Best practices feedback
3. Potential bugs or issues
4. Suggestions for improvement
5. Performance considerations

Code:
${code}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert code reviewer. Provide constructive, detailed feedback.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    sendSuccess(res, {
      review: completion.choices[0].message.content,
    }, "Code review completed successfully");
  } catch (error) {
    console.error("Error reviewing code:", error);
    sendError(res, "Failed to review code. Please try again.", 500);
  }
};

// Generate Personalized Learning Path
export const generateLearningPath = async (req, res) => {
  try {
    const { department, skillLevel, interests, goals } = req.body;

    if (!department || !skillLevel) {
      return sendBadRequest(res, "Department and skill level are required");
    }

    const prompt = `Generate a personalized learning path for a ${skillLevel} level developer in ${department}.
Interests: ${interests || "General development"}
Goals: ${goals || "Career advancement"}

Provide a structured learning path with 5-7 learning modules. Each module should have title, description, estimated hours, prerequisites, and topics. Include overall timeline in weeks.

Return ONLY a JSON object with this exact structure:
{
  "title": "string",
  "description": "string",
  "estimatedWeeks": number,
  "modules": [
    {
      "title": "string",
      "description": "string",
      "estimatedHours": number,
      "prerequisites": ["string"],
      "topics": ["string"]
    }
  ]
}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert curriculum designer. Create structured, practical learning paths. Respond with valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0].message.content;
    console.log("OpenAI response:", content);

    const learningPath = JSON.parse(content);
    console.log("Parsed learning path:", learningPath);

    sendSuccess(res, learningPath, "Learning path generated successfully");
  } catch (error) {
    console.error("Error generating learning path:", error);
    sendError(res, "Failed to generate learning path. Please try again.", 500);
  }
};

// Technical Q&A Chatbot
export const askQuestion = async (req, res) => {
  try {
    const { question, context } = req.body;

    if (!question) {
      return sendBadRequest(res, "Question is required");
    }

    const systemPrompt = context
      ? `You are a technical mentor helping an intern. Context: ${context}. Provide clear, accurate, and educational answers. Include code examples when relevant.`
      : "You are a technical mentor helping an intern. Provide clear, accurate, and educational answers. Include code examples when relevant.";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    sendSuccess(res, {
      answer: completion.choices[0].message.content,
    }, "Question answered successfully");
  } catch (error) {
    console.error("Error answering question:", error);
    sendError(res, "Failed to answer question. Please try again.", 500);
  }
};

// Generate Coding Exercise
export const generateExercise = async (req, res) => {
  try {
    const { topic, difficulty, language } = req.body;

    if (!topic || !difficulty || !language) {
      return sendBadRequest(res, "Topic, difficulty, and language are required");
    }

    const prompt = `Generate a coding exercise for ${difficulty} level in ${language} about ${topic}.

Provide:
1. Exercise title
2. Clear description of the problem
3. Requirements/specifications
4. Example input/output
5. Starter code template
6. Hints (optional)
7. Solution explanation (hidden from user initially)

Return ONLY a JSON object with this exact structure:
{
  "title": "string",
  "description": "string",
  "requirements": ["string"],
  "exampleInput": "string",
  "exampleOutput": "string",
  "starterCode": "string",
  "hints": ["string"],
  "solutionExplanation": "string"
}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert coding instructor. Create practical, well-structured exercises. Respond with valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.8,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0].message.content;
    const exercise = JSON.parse(content);

    sendSuccess(res, exercise, "Exercise generated successfully");
  } catch (error) {
    console.error("Error generating exercise:", error);
    sendError(res, "Failed to generate exercise. Please try again.", 500);
  }
};

// Generate Custom Track with Tech Stack
export const generateCustomTrack = async (req, res) => {
  try {
    const { department, skillLevel, techStackTemplateId } = req.body;

    if (!department || !skillLevel || !techStackTemplateId) {
      return sendBadRequest(res, "Department, skill level, and tech stack template are required");
    }

    // Get tech stack template from database
    const { prisma } = await import("../config/db.js");
    const techStackTemplate = await prisma.techStackTemplate.findUnique({
      where: { id: techStackTemplateId },
    });

    if (!techStackTemplate) {
      return sendNotFound(res, "Tech stack template not found");
    }

    const technologies = techStackTemplate.technologies.join(", ");
    
    const prompt = `Generate a complete custom learning track for a ${skillLevel} level developer in the ${department} department.

Tech Stack: ${technologies}
Template Description: ${techStackTemplate.description}

Create a comprehensive track with 5-8 modules. Each module should have 3-5 practical tasks. All content should be specific to the provided tech stack.

Return ONLY a JSON object with this exact structure:
{
  "title": "string",
  "description": "string",
  "modules": [
    {
      "title": "string",
      "order": number,
      "tasks": [
        {
          "title": "string",
          "description": "string",
          "order": number
        }
      ]
    }
  ]
}

Requirements:
- All modules and tasks must be practical and specific to the tech stack
- Include hands-on exercises using the specified technologies
- Progress from fundamentals to advanced concepts
- Each task should be achievable and have clear deliverables
- Include real-world scenarios and best practices`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert curriculum designer specializing in modern tech stacks. Create practical, technology-specific learning paths. Respond with valid JSON only.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0].message.content;
    console.log("OpenAI custom track response:", content);

    const trackData = JSON.parse(content);
    console.log("Parsed custom track:", trackData);

    sendSuccess(res, {
      ...trackData,
      techStackTemplateId,
      department,
      skillLevel,
      technologies: techStackTemplate.technologies,
    }, "Custom track generated successfully");
  } catch (error) {
    console.error("Error generating custom track:", error);
    sendError(res, "Failed to generate custom track. Please try again.", 500);
  }
};
