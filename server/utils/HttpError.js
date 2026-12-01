// Throw this anywhere in a route to send { error: message } with a status code.
// Example: throw new HttpError(404, "Channel not found");
export default class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
