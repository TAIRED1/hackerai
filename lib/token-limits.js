import { FREE_MAX_CONTEXT_TOKENS } from "@/lib/rate-limit/free-config";
export const MAX_TOKENS_FREE = FREE_MAX_CONTEXT_TOKENS;
export const MAX_TOKENS_PAID = 200000;
/**
 * Percentage of context window budget allocated to file uploads in Ask mode.
 * Leaves remaining budget for conversation history, system prompt, and model output.
 */
export const FILE_TOKEN_PERCENT = 0.5;
export const getMaxTokensForSubscription = (subscription, _opts) => {
    if (subscription === "free")
        return MAX_TOKENS_FREE;
    return MAX_TOKENS_PAID;
};
/**
 * Maximum total tokens allowed across all uploaded files in Ask mode.
 * Scales with the subscription's context window budget.
 */
export const getMaxFileTokens = (subscription, opts) => {
    return Math.floor(getMaxTokensForSubscription(subscription, opts) * FILE_TOKEN_PERCENT);
};
