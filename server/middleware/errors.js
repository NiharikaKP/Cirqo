import HttpError from "../utils/HttpError.js";

// Turns every unknown URL into a JSON 404.
export function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

// Picks the status and the sentence to show for any error. Used by REST and by sockets.
// extra = more fields an HttpError asked for, e.g. { moderation: true }.
export function describeError(err) {
  let status = err.status || 500;
  let message = err.message;

  if (err.type === "entity.parse.failed") {
    message = "Request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    message = "Request body is too large";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid id or value";
  } else if (err.name === "ValidationError") {
    status = 400;
  } else if (err.code === 11000) {
    // MongoDB unique index violation
    status = 409;
    message = "That already exists";
  }

  // An HttpError was written by us for the user (e.g. 502 "The AI service is not reachable"),
  // so it is shown as it is. Any other server error could contain internal details.
  if (status >= 500 && !(err instanceof HttpError)) {
    // Log the details for us, but never show them to the user.
    console.error(err);
    message = "Something went wrong on the server";
  }

  const extra = err instanceof HttpError ? err.extra : {};
  return { status, message, extra };
}

// Express 5 sends every error thrown in a route (sync or async) here.
// The 4 parameters are required: that is how Express recognises an error handler.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const { status, message, extra } = describeError(err);
  res.status(status).json({ ...extra, error: message });
}
