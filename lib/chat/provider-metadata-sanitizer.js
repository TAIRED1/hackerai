const PROVIDER_METADATA_KEYS = [
    "providerMetadata",
    "callProviderMetadata",
    "resultProviderMetadata",
];
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
function stripOpenRouterReasoningDetailsFromMetadata(metadata) {
    if (!isRecord(metadata))
        return { metadata, changed: false };
    const openrouter = metadata.openrouter;
    if (!isRecord(openrouter) || !hasOwn(openrouter, "reasoning_details")) {
        return { metadata, changed: false };
    }
    const { reasoning_details, ...openrouterRest } = openrouter;
    const cleanedMetadata = { ...metadata };
    if (Object.keys(openrouterRest).length > 0) {
        cleanedMetadata.openrouter = openrouterRest;
    }
    else {
        delete cleanedMetadata.openrouter;
    }
    return { metadata: cleanedMetadata, changed: true };
}
function sanitizeOpenRouterReasoningPartMetadata(part) {
    if (!isRecord(part))
        return { part, changed: false };
    let changed = false;
    const cleanedPart = { ...part };
    for (const key of PROVIDER_METADATA_KEYS) {
        if (!hasOwn(cleanedPart, key))
            continue;
        const result = stripOpenRouterReasoningDetailsFromMetadata(cleanedPart[key]);
        if (!result.changed)
            continue;
        changed = true;
        if (isRecord(result.metadata) &&
            Object.keys(result.metadata).length === 0) {
            delete cleanedPart[key];
        }
        else {
            cleanedPart[key] = result.metadata;
        }
    }
    return changed ? { part: cleanedPart, changed } : { part, changed: false };
}
export function stripOpenRouterReasoningMetadataFromParts(parts) {
    let changed = false;
    const nextParts = [];
    for (const part of parts) {
        const result = sanitizeOpenRouterReasoningPartMetadata(part);
        if (result.changed)
            changed = true;
        nextParts.push(result.part);
    }
    return changed ? nextParts : parts;
}
export function stripOpenRouterReasoningMetadataFromMessage(message) {
    if (!Array.isArray(message.parts))
        return message;
    const parts = stripOpenRouterReasoningMetadataFromParts(message.parts);
    return parts === message.parts ? message : { ...message, parts };
}
export function stripOpenRouterReasoningMetadataFromMessages(messages) {
    let changed = false;
    const nextMessages = messages.map((message) => {
        const sanitized = stripOpenRouterReasoningMetadataFromMessage(message);
        if (sanitized !== message)
            changed = true;
        return sanitized;
    });
    return changed ? nextMessages : messages;
}
