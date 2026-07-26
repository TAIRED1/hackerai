import { z } from "zod";
export const CHAT_MODES = ["agent", "ask"];
export function isChatMode(value) {
    return value !== null && CHAT_MODES.includes(value);
}
export const AGENT_PERMISSION_MODES = [
    "full_access",
    "ask_approval",
];
export const DEFAULT_AGENT_PERMISSION_MODE = "full_access";
export function isAgentPermissionMode(value) {
    return (typeof value === "string" &&
        AGENT_PERMISSION_MODES.includes(value));
}
export function coerceAgentPermissionMode(value) {
    return isAgentPermissionMode(value) ? value : DEFAULT_AGENT_PERMISSION_MODE;
}
export const SELECTABLE_MODELS = [
    "auto",
    "hackerai-standard",
    "hackerai-pro",
    "hackerai-max",
];
/**
 * Map of legacy ids to the current `SelectedModel` union. Covers two prior
 * shapes:
 *   1. Underlying-model ids from before the HackerAI tier rebrand.
 *   2. `hackerai-lite` from the short-lived first naming of the entry tier
 *      (renamed to `hackerai-standard` because Lite mis-described the entry tier).
 * Used by `coerceSelectedModel` to migrate values on read.
 */
export const LEGACY_MODEL_ID_MAP = {
    "sonnet-4.6": "hackerai-pro",
    "opus-4.6": "hackerai-max",
    "gemini-3-flash": "hackerai-standard",
    "kimi-k2.6": "hackerai-standard",
    // Grok was removed from the picker before the tier rebrand. These variants
    // were entry-level alternatives to the auto router,
    // so map them to Standard rather than dropping the user's preference.
    "grok-4.1": "hackerai-standard",
    "grok-4.3": "hackerai-standard",
    "grok-4.5": "hackerai-standard",
    "hackerai-lite": "hackerai-standard",
};
/**
 * Coerce any stored selected-model string into the current `SelectedModel`
 * union. Returns `null` if the value isn't recognized (caller should fall
 * back to "auto").
 */
export function coerceSelectedModel(value) {
    if (value === null)
        return null;
    if (SELECTABLE_MODELS.includes(value)) {
        return value;
    }
    // Use Object.hasOwn (not the `in` operator) to avoid matching inherited
    // properties like "toString" or "constructor" if a hostile/garbage value
    // ever reaches this function via localStorage or the request body.
    if (Object.hasOwn(LEGACY_MODEL_ID_MAP, value)) {
        return LEGACY_MODEL_ID_MAP[value];
    }
    return null;
}
export function isSelectedModel(value) {
    return (value !== null && SELECTABLE_MODELS.includes(value));
}
export function isLimitRescueRequest(value) {
    return (!!value &&
        typeof value === "object" &&
        value.type === "paid_daily_free_allowance");
}
export const SUBSCRIPTION_TIERS = [
    "free",
    "pro",
    "pro-plus",
    "ultra",
    "team",
];
export const PAID_INDIVIDUAL_SUBSCRIPTION_TIERS = [
    "pro",
    "pro-plus",
    "ultra",
];
export function isSubscriptionTier(value) {
    return (typeof value === "string" &&
        SUBSCRIPTION_TIERS.includes(value));
}
export function isPaidIndividualSubscription(value) {
    return (typeof value === "string" &&
        PAID_INDIVIDUAL_SUBSCRIPTION_TIERS.includes(value));
}
export function canUseExtraUsage(extraUsageConfig) {
    if (!extraUsageConfig?.enabled)
        return false;
    if (extraUsageConfig.monthlyRemainingDollars !== undefined &&
        extraUsageConfig.monthlyRemainingDollars <= 0) {
        return false;
    }
    const hasBalance = extraUsageConfig.hasBalance ?? (extraUsageConfig.balanceDollars ?? 0) > 0;
    return Boolean(hasBalance || extraUsageConfig.autoReloadEnabled);
}
export function canUseMaxModel(subscription, options = {}) {
    if (subscription === "ultra")
        return true;
    if (subscription === "free")
        return false;
    return (options.extraUsageAvailable ?? canUseExtraUsage(options.extraUsageConfig));
}
export const normalizeMaxModelForSubscription = (model, subscription, options = {}) => {
    if (model === "hackerai-max" && !canUseMaxModel(subscription, options)) {
        return "hackerai-pro";
    }
    return model;
};
export function normalizeSelectedModelForSubscription(model, subscription) {
    if (subscription === "free")
        return "auto";
    return model ?? "auto";
}
export function normalizeSelectedModelOverrideForSubscription(model, subscription) {
    if (subscription === "free")
        return "auto";
    return model ?? undefined;
}
export const VALID_NOTE_CATEGORIES = [
    "general",
    "findings",
    "methodology",
    "questions",
    "plan",
];
export const isSidebarFile = (content) => {
    return "path" in content && !("requestedPaths" in content);
};
export const isSidebarTerminal = (content) => {
    return "command" in content && !("proxyAction" in content);
};
export const isSidebarProxy = (content) => {
    return "proxyAction" in content;
};
export const isSidebarWebSearch = (content) => {
    return "results" in content && "query" in content;
};
export const isSidebarNotes = (content) => {
    return "notes" in content && "action" in content;
};
export const isSidebarSharedFiles = (content) => {
    return "requestedPaths" in content;
};
export const TODO_STATUS_VALUES = [
    "pending",
    "in_progress",
    "completed",
    "cancelled",
];
export const messageMetadataSchema = z.object({
    feedbackType: z.enum(["positive", "negative"]).optional(),
    isAutoContinue: z.boolean().optional(),
    mode: z.enum(["agent", "ask"]).optional(),
    createdAt: z.number().optional(),
    generationStartedAt: z.number().optional(),
    generationTimeMs: z.number().optional(),
});
