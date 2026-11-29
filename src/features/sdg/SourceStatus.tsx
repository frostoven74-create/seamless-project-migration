import { useQuery } from "@tanstack/react-query";
import { LiveAge } from "@/components/site/LiveTime";
import { cn } from "@/lib/utils";
import { SOURCES } from "./sources";
import { checkSources, type SourceProbe } from "./source-status.functions";

export type ProbeKind = "reachable" | "blocked" | "failed" | "pending";

/**
 * One HTTP response is not a verdict on a source. A 403/429 usually means the site refuses
 * automated requests (bot protection) even though it works in a browser, so it is reported
 * separately from a timeout or a server error.
 */
export function classifyProbe(probe: SourceProbe | undefined): ProbeKind {
  if (!probe) return "pending";
  if (probe.status !== null) {
    if (probe.status >= 200 && probe.status < 400) return "reachable";
    if (probe.status === 401 || probe.status === 403 || probe.status === 429) return "blocked";
    return "failed";
  }
  return "failed";
}

/** Server-side reachability check, refreshed every minute while the page is open. */
export function useSourceStatus() {
  const q = useQuery({
    queryKey: ["source-status"],
    queryFn: () => checkSources(),
    enabled: typeof window !== "undefined",
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const probes = q.data?.probes ?? [];
  const byId = new Map<string, SourceProbe>(probes.map((p) => [p.id, p]));
  const kinds = probes.map(classifyProbe);

  return {
    status: q,
    byId,
    reachable: kinds.filter((k) => k === "reachable").length,
    blocked: kinds.filter((k) => k === "blocked").length,
    failed: kinds.filter((k) => k === "failed").length,
    total: SOURCES.length,
    checkedAt: q.data ? Date.parse(q.data.checkedAt) : null,
  };
}

const TONE: Record<ProbeKind, string> = {
  reachable: "text-sprout",
  blocked: "text-lichen",
  failed: "text-gold",
  pending: "text-lichen/60",
};

const DOT: Record<ProbeKind, string> = {
  reachable: "bg-sprout",
  blocked: "border border-lichen",
  failed: "bg-gold",
  pending: "bg-lichen/40",
};

export function SourceCheckCell({ probe }: { probe: SourceProbe | undefined }) {
  const kind = classifyProbe(probe);
  if (!probe) return <span className="font-mono text-[10px] text-lichen/60">checking…</span>;

  const detail =
    probe.status === null ? (probe.error ?? "no answer") : `HTTP ${probe.status}`;
  const note =
    kind === "blocked"
      ? "refuses automated requests"
      : kind === "reachable"
        ? "answered"
        : probe.status === null
          ? "no answer"
          : "server error";

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5 font-mono text-[10px]", TONE[kind])}>
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[kind])} />
      {detail} · {probe.ms} ms
      <span className="basis-full normal-case tracking-normal text-lichen/70">{note}</span>
    </span>
  );
}

export function SourceCheckSummary({
  reachable,
  blocked,
  failed,
  total,
  checkedAt,
  pending,
}: {
  reachable: number;
  blocked: number;
  failed: number;
  total: number;
  checkedAt: number | null;
  pending: boolean;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-hairline pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-lichen">
      <span aria-hidden className="size-1 animate-pulse rounded-full bg-sprout" />
      {pending ? (
        <span>Server check running…</span>
      ) : (
        <span className="flex flex-wrap items-center gap-x-3">
          <span className="text-sprout">{reachable} answered</span>
          {blocked > 0 && <span>{blocked} refuse automated requests</span>}
          {failed > 0 && <span className="text-gold">{failed} gave no page</span>}
          <span className="text-lichen/80">of {total}</span>
        </span>
      )}
      <span className="text-lichen/80">
        <LiveAge at={checkedAt} label="checked" /> · re-checks every 60 s
      </span>
      <span className="basis-full normal-case tracking-normal text-lichen/70">
        Each status is one HTTP request made by this site's server to the source's own URL:
        reachability only, not a review of its content. A site that blocks automated requests can
        still be correct in a browser.
      </span>
    </div>
  );
}
