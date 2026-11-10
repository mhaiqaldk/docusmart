/**
 * Shared helpers for API route handlers.
 *
 * Every error response in DocuSmart has the same shape so that clients
 * (the web UI, curl, Postman, etc.) can handle failures consistently:
 *
 *   { "success": false, "error": "Human readable message", "code": "MACHINE_CODE" }
 */
import { NextResponse } from "next/server";

/**
 * An error that carries an HTTP status and a machine-readable code.
 * Throw this anywhere inside a route (or a lib called by a route) and the
 * route's catch block can turn it into a clean JSON response.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Build a JSON error response in the standard DocuSmart shape. */
export function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ success: false, error: message, code }, { status });
}

/**
 * Convert any thrown value into a JSON error response.
 * - Known ApiErrors keep their status/code/message.
 * - Anything else becomes a generic 500 (details only go to the server log,
 *   never to the client, so we don't leak internals or secrets).
 */
export function handleRouteError(error: unknown, context: string) {
  if (error instanceof ApiError) {
    return errorResponse(error.status, error.code, error.message);
  }
  console.error(`[${context}] Unexpected error:`, error);
  return errorResponse(500, "INTERNAL_ERROR", "An unexpected server error occurred.");
}
