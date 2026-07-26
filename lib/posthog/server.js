import PostHogClient from "@/app/posthog";
import { emitPostHogLog, flushPostHogLogs } from "@/lib/posthog/logs";
let cachedClient;
function getClient() {
    if (cachedClient === undefined) {
        cachedClient = PostHogClient();
    }
    return cachedClient;
}
const TELEMETRY_STRING_MAX_LENGTH = 2_000;
function distinctIdFor(userId) {
    return typeof userId === "string" && userId.length > 0 ? userId : "system";
}
function getEnvironment() {
    return (process.env.VERCEL_ENV ??
        process.env.NODE_ENV ??
        process.env.ENVIRONMENT ??
        "unknown");
}
function getServiceName() {
    return process.env.POSTHOG_LOG_SERVICE_NAME ?? "hackerai-web";
}
function truncate(value, maxLength = TELEMETRY_STRING_MAX_LENGTH) {
    return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
}
function stringifyUnknown(value) {
    if (typeof value === "string")
        return value;
    try {
        return JSON.stringify(value);
    }
    catch {
        return String(value);
    }
}
function eventNameFor(message, fallback = "application_log") {
    const normalized = message
        .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
        .replace(/[^\w]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .toLowerCase();
    return normalized.length > 0 ? normalized.slice(0, 100) : fallback;
}
function serializeError(error) {
    if (error instanceof Error) {
        return {
            error_name: error.name,
            error_message: truncate(error.message),
            ...(error.stack && { error_stack: truncate(error.stack, 4_000) }),
            ...("cause" in error &&
                error.cause !== undefined && {
                error_cause: error.cause instanceof Error
                    ? truncate(error.cause.message)
                    : truncate(String(error.cause)),
            }),
        };
    }
    if (error === undefined)
        return {};
    return {
        error_name: "UnknownError",
        error_message: truncate(stringifyUnknown(error)),
    };
}
function commonLogFields({ level, event, message, userId, }) {
    return {
        level,
        event,
        message,
        service: getServiceName(),
        environment: getEnvironment(),
        ...(userId && { posthogDistinctId: userId, user_id: userId }),
        timestamp: new Date().toISOString(),
    };
}
function emitStructuredLog(level, message, fields) {
    const event = typeof fields.event === "string" && fields.event.length > 0
        ? fields.event
        : eventNameFor(message);
    const { userId, error, ...rest } = fields;
    try {
        return emitPostHogLog({
            level,
            event,
            body: message,
            attributes: {
                ...commonLogFields({ level, event, message, userId }),
                ...rest,
                ...serializeError(error),
            },
        });
    }
    catch {
        return false;
    }
}
export const phLogger = {
    error(message, fields = {}) {
        const wroteLog = emitStructuredLog("error", message, fields);
        const client = getClient();
        if (!client) {
            if (!wroteLog)
                console.error(message, fields);
            return;
        }
        try {
            const { userId, error, ...rest } = fields;
            const exception = error instanceof Error ? error : new Error(message);
            const event = typeof fields.event === "string" && fields.event.length > 0
                ? fields.event
                : eventNameFor(message);
            client.captureException(exception, distinctIdFor(userId), {
                ...commonLogFields({ level: "error", event, message, userId }),
                ...serializeError(exception),
                message,
                ...rest,
            });
        }
        catch (telemetryError) {
            console.error(message, { ...fields, telemetryError });
        }
    },
    warn(message, fields = {}) {
        const wroteLog = emitStructuredLog("warn", message, fields);
        if (!wroteLog)
            console.warn(message, fields);
    },
    info(message, fields = {}) {
        const wroteLog = emitStructuredLog("info", message, fields);
        if (!wroteLog)
            console.log(message, fields);
    },
    event(name, fields = {}) {
        const client = getClient();
        if (!client)
            return;
        try {
            const { userId, eventUuid, $set, ...rest } = fields;
            client.capture({
                distinctId: distinctIdFor(userId),
                event: name,
                ...(eventUuid && { uuid: eventUuid }),
                properties: { ...rest, ...($set && { $set }) },
            });
        }
        catch {
            // best-effort
        }
    },
    async flush() {
        await Promise.allSettled([getClient()?.flush(), flushPostHogLogs()]);
    },
};
