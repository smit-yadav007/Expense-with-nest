export default class HttpException extends Error {
  status: number;
  errors: any;

  constructor(status: number, message: string, errors: any = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
