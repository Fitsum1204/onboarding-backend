import { z } from "../middleware/validateRequest.js";

const difficultyEnum = z.enum(["beginner", "intermediate", "advanced"]);

export const reviewCodeSchema = z.object({
  code: z.string().trim().min(1, "Code is required").max(20000),
  language: z.string().trim().max(50).optional(),
});

export const generateLearningPathSchema = z.object({
  department: z.string().trim().min(1, "Department is required").max(100),
  skillLevel: z.string().trim().min(1, "Skill level is required").max(100),
  interests: z.string().trim().max(500).optional(),
  goals: z.string().trim().max(500).optional(),
});

export const askQuestionSchema = z.object({
  question: z.string().trim().min(1, "Question is required").max(4000),
  context: z.string().trim().max(2000).optional(),
});

export const generateExerciseSchema = z.object({
  topic: z.string().trim().min(1, "Topic is required").max(200),
  difficulty: difficultyEnum,
  language: z.string().trim().min(1, "Language is required").max(100),
});

export const generateCustomTrackSchema = z.object({
  department: z.string().trim().min(1, "Department is required").max(100),
  skillLevel: z.string().trim().min(1, "Skill level is required").max(100),
  techStackTemplateId: z.string().trim().uuid("Invalid tech stack template id"),
});
