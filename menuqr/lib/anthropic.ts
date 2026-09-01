import Anthropic from "@anthropic-ai/sdk";

/** True once ANTHROPIC_API_KEY is present (server-side only, never NEXT_PUBLIC_). */
export const isAnthropicConfigured =
  (process.env.ANTHROPIC_API_KEY ?? "").length > 0;

/** Server-only Anthropic client. Throws if the key is missing. */
export function anthropic() {
  if (!isAnthropicConfigured) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set — add it in Vercel (and .env.local) to enable menu import.",
    );
  }
  // Workspace-scoped / identity-linked keys require an explicit workspace id
  // header on every request. Plain keys don't need this.
  const workspaceId = process.env.ANTHROPIC_WORKSPACE_ID?.trim();
  return new Anthropic(
    workspaceId
      ? { defaultHeaders: { "anthropic-workspace-id": workspaceId } }
      : {},
  );
}
