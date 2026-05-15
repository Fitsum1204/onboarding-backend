export const sendResponse = (res, statusCode, success, message = "", data = null) => {
  const body = {
    success,
    message: message || (success ? "Operation successful" : "Operation failed"),
  };

  if (data !== null && data !== undefined) {
    body.data = data;
  }

  return res.status(statusCode).json(body);
};

export const sendSuccess = (res, data = null, message = "Operation successful", statusCode = 200) =>
  sendResponse(res, statusCode, true, message, data);

export const sendError = (res, message = "Operation failed", statusCode = 500) =>
  sendResponse(res, statusCode, false, message);

export const sendBadRequest = (res, message = "Invalid request") =>
  sendError(res, message, 400);

export const sendNotFound = (res, message = "Resource not found") =>
  sendError(res, message, 404);

export const sendUnauthorized = (res, message = "Unauthorized") =>
  sendError(res, message, 401);

export const sendForbidden = (res, message = "Forbidden") =>
  sendError(res, message, 403);

export const sendConflict = (res, message = "Conflict") =>
  sendError(res, message, 409);
