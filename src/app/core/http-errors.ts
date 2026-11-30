import { HttpErrorResponse } from '@angular/common/http';

export function errorMessages(err: HttpErrorResponse): string[] {
  const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
  if (err.status === 400 && body?.fieldErrors) {
    return Object.values(body.fieldErrors);
  }
  if (body?.message && [400, 404, 409].includes(err.status)) {
    return [body.message];
  }
  return ['Something went wrong. Please try again.'];
}
