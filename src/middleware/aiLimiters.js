import rateLimit from "express-rate-limit";

const createAILimiter = (maxRequests, windowMinutes, operation) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max: maxRequests,
    message: `Too many ${operation} requests. Please try again later.`,
    standardHeaders: false,
    skip: (req) => req.user?.role === "ADMIN",
  });

export const aiLimiters = {
  reviewCode: createAILimiter(
    Number(process.env.AI_REVIEW_CODE_LIMIT || 10),
    Number(process.env.AI_REVIEW_CODE_WINDOW || 60),
    "code review"
  ),

  generateLearningPath: createAILimiter(
    Number(process.env.AI_LEARNING_PATH_LIMIT || 5),
    Number(process.env.AI_LEARNING_PATH_WINDOW || 60),
    "learning path generation"
  ),

  askQuestion: createAILimiter(
    Number(process.env.AI_ASK_LIMIT || 20),
    Number(process.env.AI_ASK_WINDOW || 60),
    "questions"
  ),

  generateExercise: createAILimiter(
    Number(process.env.AI_EXERCISE_LIMIT || 10),
    Number(process.env.AI_EXERCISE_WINDOW || 60),
    "exercise generation"
  ),

  generateCustomTrack: createAILimiter(
    Number(process.env.AI_CUSTOM_TRACK_LIMIT || 2),
    Number(process.env.AI_CUSTOM_TRACK_WINDOW || 1440),
    "custom track generation"
  ),
};
