import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map(value => {
        if (value && typeof value === 'object') {
          if ('success' in value) {
            // Transform id to _id in the data field if it exists
            if (value.data) {
              value.data = this.transformIdsToUnderscoreIds(value.data);
            }
            return value;
          }

          if ('message' in value || 'data' in value) {
            return {
              success: true,
              message: (value as any).message ?? '',
              data: this.transformIdsToUnderscoreIds((value as any).data ?? null),
              error: null,
            };
          }
        }

        return {
          success: true,
          message: '',
          data: this.transformIdsToUnderscoreIds(value ?? null),
          error: null,
        };
      })
    );
  }

  private transformIdsToUnderscoreIds(data: any): any {
    if (!data) return data;

    if (Array.isArray(data)) {
      return data.map(item => this.transformIdsToUnderscoreIds(item));
    }

    if (typeof data === 'object' && data !== null) {
      const transformed: any = {};
      for (const [key, value] of Object.entries(data)) {
        if (key === 'id' && typeof value === 'string') {
          transformed._id = value;
        } else {
          transformed[key] = this.transformIdsToUnderscoreIds(value);
        }
      }
      return transformed;
    }

    return data;
  }
}
