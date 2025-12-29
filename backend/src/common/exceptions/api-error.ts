import HttpException from "./http.exception";

export default class ApiError {
  static badRequest(message: string, errors: any = null) {
    return new HttpException(400, message, errors);
  }

  static unauthorized(message = "Unauthorized") {
    return new HttpException(401, message);
  }

  static forbidden(message = "Forbidden") {
    return new HttpException(403, message);
  }

  static notFound(message = "Resource not found") {
    return new HttpException(404, message);
  }

  static internal(message = "Internal server error") {
    return new HttpException(500, message);
  }
}
