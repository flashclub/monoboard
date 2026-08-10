import { NextResponse } from 'next/server';
import { ApiAuthError } from './auth-key';
import { BillingError } from './billing';
import { UpstreamError } from '@/lib/upstreams/types';

/**
 * Shared error→response mapping for /v1/* API routes. Converts known error
 * types (ApiAuthError, BillingError, UpstreamError) into the documented
 * { error: { code, message } } envelope with appropriate HTTP status.
 *
 * Unknown errors get a generic 500.
 */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiAuthError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.statusCode },
    );
  }
  if (error instanceof BillingError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.statusCode },
    );
  }
  if (error instanceof UpstreamError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.statusCode },
    );
  }

  console.error('[v1-api] unexpected error:', error);
  return NextResponse.json(
    { error: { code: 'internal_error', message: 'An unexpected error occurred' } },
    { status: 500 },
  );
}
