import { createServerFn } from "@tanstack/react-start";
import { SOURCES } from "./sources";

/**
 * Live source verification. The server makes one HTTP request per registered source and reports
 * what came back. This is reachability, not a review of the content, and the UI says so.
 */
export type SourceProbe = {
  id: string;
  url: string;
  ok: boolean;
  status: number | null;
  ms: number;
  error: string | null;
};

export type SourceStatusReport = {
  checkedAt: string;
  probes: SourceProbe[];
};

const TTL_MS = 60 * 1000;
const TIMEOUT_MS = 6000;

let cache: { at: number; report: SourceStatusReport } | null = null;

async function probe(url: string): Promise<Omit<SourceProbe, "id" | "url">> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { accept: "text/html,application/json;q=0.9,*/*;q=0.8" },
    });
    // The body is never read: this check is only about whether the source answers.
    void r.body?.cancel();
    return { ok: r.status >= 200 && r.status < 400, status: r.status, ms: Date.now() - started, error: null };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      status: null,
      ms: Date.now() - started,
      error: aborted ? `no answer within ${TIMEOUT_MS / 1000} s` : "no HTTP answer",
    };
  } finally {
    clearTimeout(timer);
  }
}

export const checkSources = createServerFn({ method: "GET" }).handler(
  async (): Promise<SourceStatusReport> => {
    if (cache && Date.now() - cache.at < TTL_MS) return cache.report;
    const probes = await Promise.all(
      SOURCES.map(async (s) => ({ id: s.id, url: s.url, ...(await probe(s.url)) })),
    );
    const report: SourceStatusReport = { checkedAt: new Date().toISOString(), probes };
    cache = { at: Date.now(), report };
    return report;
  },
);
