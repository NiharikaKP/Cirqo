// Throw this anywhere in a route to send { error: message } with a status code.
// Example: throw new HttpError(404, "Channel not found");
// extra = more fields for the answer, e.g. { moderation: true } → { error, moderation: true }
export default class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}
