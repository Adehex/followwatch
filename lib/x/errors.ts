import { XProviderError, XProviderErrorKind } from "./types";

/**
 * Maps internal error kinds to the exact user-facing copy from the product
 * spec (section 19). Raw provider/API errors are logged server-side via
 * logServerError() and never shown to the user.
 */
const USER_MESSAGES: Record<XProviderErrorKind, string> = {
  AUTH_FAILED: "Unable to connect your X account. Please try again.",
  RATE_LIMITED: "X API rate limit reached. We'll try again later.",
  UNAVAILABLE: "X is temporarily unavailable. Your data is safe and we'll retry.",
  INSUFFICIENT_ACCESS:
    "This feature needs a higher level of X API access than this app currently has. We'll show what we can in the meantime.",
  UNKNOWN: "Something went wrong talking to X. We'll try again shortly.",
};

export function toUserMessage(error: unknown): string {
  if (error instanceof XProviderError) {
    return USER_MESSAGES[error.kind];
  }
  return "Something unexpected happened. Please try again.";
}

/**
 * Logs full error detail server-side only. Swap the console.error below for
 * your structured logger of choice (Pino, Sentry, etc.) — kept minimal here
 * so this template has no hard dependency on a specific logging vendor.
 */
export function logServerError(context: string, error: unknown): void {
  // eslint-disable-next-line no-console
  console.error(`[followwatch] ${context}:`, error);
}
