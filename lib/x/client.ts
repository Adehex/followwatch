import { XProvider } from "./types";
import { MockXProvider } from "./mock-provider";
import { OfficialXProvider } from "./official-provider";

let cachedProvider: XProvider | null = null;

/**
 * Single entry point for getting an X data provider. Every other file in
 * the app (API routes, the sync engine, pages) should call this instead of
 * importing MockXProvider / OfficialXProvider directly — that's the whole
 * point of the abstraction layer described in the project spec.
 */
export function getXProvider(): XProvider {
  if (cachedProvider) return cachedProvider;

  const requested = process.env.X_PROVIDER ?? "official";

  // Hard safety gate: mock data must never be reachable in a production
  // deployment, even if X_PROVIDER is misconfigured.
  if (requested === "mock" && process.env.NODE_ENV === "production") {
    throw new Error(
      "X_PROVIDER=mock is not allowed when NODE_ENV=production. " +
        "Set X_PROVIDER=official and configure real X API credentials."
    );
  }

  cachedProvider = requested === "mock" ? new MockXProvider() : new OfficialXProvider();
  return cachedProvider;
}
