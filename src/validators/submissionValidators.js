import { z } from "../middleware/validateRequest.js";

const githubRepositorySchema = z
  .string()
  .trim()
  .min(1, "GitHub URL is required")
  .refine((value) => {
    try {
      const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      const parsed = new URL(normalized);
      const host = parsed.hostname.toLowerCase();
      const pathParts = parsed.pathname.split("/").filter(Boolean);
      return (host === "github.com" || host === "www.github.com") && pathParts.length >= 2;
    } catch {
      return false;
    }
  }, "A valid GitHub repository URL is required");

export const submitTaskSchema = z.object({
  taskId: z.string().trim().uuid("Invalid task id"),
  githubUrl: githubRepositorySchema,
  note: z.string().trim().max(2000).optional(),
});

export const updateSubmissionParamsSchema = z.object({
  taskId: z.string().trim().uuid("Invalid task id"),
});

export const updateSubmissionBodySchema = z.object({
  githubUrl: githubRepositorySchema,
  note: z.string().trim().max(2000).optional(),
});

export const reviewSubmissionParamsSchema = z.object({
  id: z.string().trim().uuid("Invalid submission id"),
});

export const reviewSubmissionBodySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  feedback: z.string().trim().max(2000).optional(),
});
