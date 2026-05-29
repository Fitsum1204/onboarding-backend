import { z } from "zod";

const formatIssues = (issues) =>
  issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));

export const validateRequest = (schemas = {}) => {
  const { body, params, query } = schemas;

  return (req, res, next) => {
    if (body) {
      const parsed = body.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: formatIssues(parsed.error.issues),
        });
      }
      req.body = parsed.data;
    }

    if (params) {
      const parsed = params.safeParse(req.params);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: formatIssues(parsed.error.issues),
        });
      }
      req.params = parsed.data;
    }

    if (query) {
      const parsed = query.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: formatIssues(parsed.error.issues),
        });
      }

      // Preserve validated query in a stable place even when req.query is getter-only.
      req.validatedQuery = parsed.data;
    }

    return next();
  };
};

export { z };
