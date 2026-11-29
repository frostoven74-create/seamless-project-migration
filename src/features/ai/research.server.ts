import { getRequestHeader } from "@tanstack/react-start/server";
import { GOALS, isOfficialTarget } from "@/features/sdg/sdgs";
import { SOURCES } from "@/features/sdg/sources";
import { CATEGORIES } from "@/features/ripple-engine/pilot";
import {
  AI_MODEL,
  PROMPT_VERSION,
  rawBrief,
  sanitiseBrief,
  type ResearchInput,
  type SanitisedBrief,
} from "./brief";

/**
 * The research step calls the Gemini API server-side with the API_KEY secret (a Google AI Studio
 * key). Requests use `x-goog-api-key` and JSON output mode; the key never leaves the server and the
 * answer is validated and sanitised here before the user sees it.
 *
 * Free-tier keys run out of quota for the newest models first (they answer 429), so a run walks
 * down a chain of Flash models instead of failing: AI_MODEL (if set) then the models below.
 */
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 75_000;
const MODEL_CHAIN = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite"];

export const NOT_CONFIGURED =
  "AI research is not switched on for this deployment (the API_KEY secret is missing). The pilot analysis below still works without it.";

function aiConfig() {
  const key = (process.env["API_KEY"] ?? process.env["GEMINI_API_KEY"] ?? "").trim();
  const model = (process.env["AI_MODEL"] ?? AI_MODEL).trim().replace(/^(google|models)\//, "");
  return { key, model };
}

export function aiConfigured() {
  return aiConfig().key.length > 0;
}

class ProviderError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(`AI provider responded ${status}`);
    this.name = "ProviderError";
  }
}

/* Best-effort per-visitor limit (per server instance): protects the shared AI budget. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_RUNS = 6;
const hits = new Map<string, number[]>();
export function clientKey() {
  const raw = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anon";
  return raw.split(",")[0]!.trim();
}

export function rateLimit(key: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_RUNS) {
    hits.set(key, recent);
    return { ok: false as const, retryInMin: Math.ceil((WINDOW_MS - (now - recent[0]!)) / 60000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return { ok: true as const };
}

const ROLES = `You are the EARTH//OS research pipeline. You work in four roles and return ONE JSON object.
RESEARCH SPECIALIST — identify plausible root causes and, for each, how a school could verify it. Cite ONLY source ids from the SOURCE REGISTER provided; you cannot browse, so never invent studies, statistics or URLs.
SDG ANALYST — map the problem to OFFICIAL target codes from the TARGET LIST only (e.g. "6.4"). Mark "direct" only when the problem is literally what the target measures; otherwise "indirect". Explain each link in one or two sentences.
SOLUTION ARCHITECT — propose 2–4 practical interventions that respect the stated budget, time, resources and infrastructure. Describe considerations and risks. Do NOT give savings, costs or impact numbers: EARTH//OS calculates those deterministically from measured inputs.
IMPACT ANALYST — list the measurements the user must take before any estimate is trustworthy, and the main uncertainties.
Also list any contradictions or tensions you notice in the user's description (empty array if none).
Rules: no numbers that the user did not provide; no claims of verification; plain English; concise.`;

function context(input: ResearchInput) {
  const cat = CATEGORIES.find((c) => c.id === input.categoryId)!;
  const targets = GOALS.flatMap((g) =>
    g.targets.map((t) => `${t.code}: ${t.description.slice(0, 160)}`),
  ).join("\n");
  const sources = SOURCES.map((s) => `${s.id} — ${s.name} (${s.org}). Used for: ${s.usedFor}`).join(
    "\n",
  );
  return `PILOT CATEGORY: ${cat.name}
KNOWN PILOT CAUSES (EARTH//OS analysis): ${cat.causes.join("; ")}
PILOT INTERVENTIONS ALREADY MODELLED: ${cat.interventions.map((i) => i.name).join("; ")}

USER DESCRIPTION
Problem: ${input.problem}
Location: ${[input.place, input.countryName].filter(Boolean).join(", ") || "not given"}
Affected people: ${input.affected || "not given"}
Existing conditions: ${input.conditions || "not given"}
Available resources: ${input.resources || "not given"}
Budget: ${input.budget ?? "not given"} ${input.currency}
Time available: ${input.months} months
People who benefit: ${input.beneficiaries ?? "not given"}
Infrastructure available: ${input.infra.join(", ") || "none listed"}

SOURCE REGISTER (cite only these ids)
${sources}

TARGET LIST (official UN SDG targets — use only these codes)
${targets}

Return one JSON object with exactly these fields: summary, rootCauses[{cause,rationale,howToVerify}], targets[{code,relation,rationale}], interventions[{name,description,considerations,risks}], measurementsNeeded[], uncertainties[], sourceIds[], contradictions[].`;
}

/** Text of the first candidate's parts; a safety block or refusal becomes an error. */
function answerText(payload: unknown): string {
  const body = payload as {
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
  };
  if (body.promptFeedback?.blockReason) throw new Error("The model declined this request.");
  const candidate = body.candidates?.[0];
  if (!candidate) return "";
  if (candidate.finishReason && /SAFETY|BLOCKLIST|PROHIBITED/i.test(candidate.finishReason)) {
    throw new Error("The model declined this request.");
  }
  return (candidate.content?.parts ?? []).map((p) => p.text ?? "").join("");
}

/** The first JSON object in the text (JSON mode still allows stray prose). */
function jsonFrom(text: string): unknown {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object in the model answer");
  return JSON.parse(trimmed.slice(start, end + 1));
}

/** Quota exhausted or overloaded: worth trying the next model in the chain. */
const RETRYABLE = new Set([429, 503]);

async function callModel(input: ResearchInput, cfg: { key: string; model: string }) {
  const models = [...new Set([cfg.model, ...MODEL_CHAIN])];
  let last: ProviderError | undefined;
  for (const model of models) {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": cfg.key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: ROLES }] },
          contents: [{ role: "user", parts: [{ text: context(input) }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (e) {
      if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
        throw new ProviderError(504, `provider did not answer within ${TIMEOUT_MS / 1000}s`);
      }
      throw new ProviderError(0, e instanceof Error ? e.message : "network failure");
    }
    if (res.ok) return { text: answerText(await res.json()), model };
    last = new ProviderError(res.status, await res.text().catch(() => ""));
    if (!RETRYABLE.has(last.status)) throw last;
    console.warn("ripple research: model unavailable, trying next", model, last.status);
  }
  throw last ?? new ProviderError(0, "no model attempted");
}

export type ResearchOutcome =
  | {
      ok: true;
      brief: SanitisedBrief;
      droppedTargets: string[];
      droppedSources: string[];
      latencyMs: number;
      model: string;
      promptVersion: string;
    }
  | { ok: false; error: string; latencyMs: number; model: string; promptVersion: string };

export async function runResearch(input: ResearchInput): Promise<ResearchOutcome> {
  const cfg = aiConfig();
  const meta = { model: cfg.model, promptVersion: PROMPT_VERSION };
  if (!cfg.key) return { ok: false, error: NOT_CONFIGURED, latencyMs: 0, ...meta };

  const started = Date.now();
  try {
    const { text, model } = await callModel(input, cfg);
    const used = { model, promptVersion: PROMPT_VERSION };
    if (!text) {
      return {
        ok: false,
        error: "The AI returned no analysis. Try again in a moment.",
        latencyMs: Date.now() - started,
        ...used,
      };
    }
    const parsed = rawBrief.safeParse(jsonFrom(text));
    if (!parsed.success) {
      console.error("ripple research: schema mismatch", parsed.error.issues.slice(0, 5));
      return {
        ok: false,
        error: "The AI answer did not match the required structure, so it was discarded.",
        latencyMs: Date.now() - started,
        ...used,
      };
    }
    const known = new Set(SOURCES.map((s) => s.id));
    const { brief, droppedTargets, droppedSources } = sanitiseBrief(
      parsed.data,
      isOfficialTarget,
      known,
    );
    return {
      ok: true,
      brief,
      droppedTargets,
      droppedSources,
      latencyMs: Date.now() - started,
      ...used,
    };
  } catch (e) {
    const latencyMs = Date.now() - started;
    if (e instanceof ProviderError) {
      console.error("ripple research: provider error", e.status, e.detail.slice(0, 400));
      const msg =
        e.status === 0
          ? "The AI provider could not be reached from this deployment. The pilot analysis still works without it."
          : e.status === 504
            ? "The AI provider did not answer in time. Try again in a moment. The pilot analysis still works without it."
            : e.status === 400 && /API key|API_KEY|invalid/i.test(e.detail)
              ? "The AI provider rejected the API_KEY for this deployment. Check the secret and try again."
              : e.status === 401 || e.status === 403
                ? "The AI provider refused the API_KEY for this deployment. Check the secret and try again."
                : e.status === 429
                  ? "The AI research quota for this key is used up for now. It resets daily. The pilot analysis still works without it."
                  : e.status === 503
                    ? "The AI service is busy right now. Try again in a minute. The pilot analysis still works without it."
                    : (e.status === 404 || e.status === 400) &&
                        /is not found|not found for api version|is not supported for generatecontent|does not support generatecontent|unknown model|no longer available/i.test(
                          e.detail,
                        )
                      ? `The AI provider does not serve the model "${cfg.model}". Set the AI_MODEL secret to a model this key can use.`
                      : "The AI service could not complete this request. The pilot analysis still works without it.";
      return { ok: false, error: msg, latencyMs, ...meta };
    }
    console.error("ripple research: failure", e instanceof Error ? e.message : e);
    return {
      ok: false,
      error: "The AI research step failed. The pilot analysis still works without it.",
      latencyMs,
      ...meta,
    };
  }
}
