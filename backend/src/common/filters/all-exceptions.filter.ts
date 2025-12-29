import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

import Logger from '../utils/logger.util';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const legacyStatus = this.getLegacyStatus(exception);
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : (legacyStatus ?? HttpStatus.INTERNAL_SERVER_ERROR);

    const errorResponse = exception instanceof HttpException ? exception.getResponse() : undefined;

    // Log detailed information for debugging
    console.log('=== EXCEPTION CAUGHT ===');
    console.log('Status:', status);
    console.log('Exception:', exception);
    console.log('Error Response:', errorResponse);
    console.log('Request Body:', request.body);
    console.log('Request Headers:', request.headers);
    console.log('========================');

    const resolved = this.resolveMessageAndError(exception, errorResponse);

    Logger.error(resolved.message || 'Unknown error');

    response.status(status).json({
      success: false,
      message: resolved.message || 'Internal server error',
      error: resolved.error,
    });
  }

  private getLegacyStatus(exception: unknown): number | null {
    if (!exception || typeof exception !== 'object') {
      return null;
    }

    const status = (exception as any).status;
    return typeof status === 'number' ? status : null;
  }

  private resolveMessageAndError(
    exception: unknown,
    errorResponse: any
  ): {
    message: string;
    error: any;
  } {
    if (exception && typeof exception === 'object') {
      const legacyErrors = (exception as any).errors;
      const legacyMessage = (exception as any).message;

      if (legacyErrors !== undefined || legacyMessage !== undefined) {
        return {
          message: typeof legacyMessage === 'string' ? legacyMessage : '',
          error: legacyErrors ?? null,
        };
      }
    }

    if (typeof errorResponse === 'string') {
      return { message: errorResponse, error: null };
    }

    if (errorResponse && typeof errorResponse === 'object') {
      const messageValue = (errorResponse as any).message;
      const message = Array.isArray(messageValue)
        ? messageValue.join(', ')
        : ((messageValue as string) ?? (errorResponse as any).error);

      const error =
        (errorResponse as any).errors ?? (Array.isArray(messageValue) ? messageValue : null);

      return { message: message ?? '', error };
    }

    if (exception instanceof Error) {
      return { message: exception.message, error: null };
    }

    return { message: '', error: null };
  }
}
