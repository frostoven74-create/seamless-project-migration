import { createServerFn } from "@tanstack/react-start";
import { AI_MODEL, PROMPT_VERSION, researchInput } from "./brief";
import { aiConfigured, clientKey, NOT_CONFIGURED, rateLimit, runResearch } from "./research.server";

/** Public server function: validated input, per-visitor rate limit, no user data stored server-side. */
export const runRippleResearch = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => researchInput.parse(data))
  .handler(async ({ data }) => {
    // A missing key is a deployment problem, not a visitor's: say so plainly and do not spend the
    // visitor's rate-limit budget on calls that cannot succeed.
    if (!aiConfigured()) {
      return {
        ok: false as const,
        error: NOT_CONFIGURED,
        latencyMs: 0,
        model: AI_MODEL,
        promptVersion: PROMPT_VERSION,
      };
    }
    const rl = rateLimit(clientKey());
    if (!rl.ok) {
      return {
        ok: false as const,
        error: `Research limit reached for now. Try again in about ${rl.retryInMin} min.`,
        latencyMs: 0,
        model: "",
        promptVersion: "",
      };
    }
    return runResearch(data);
  });
