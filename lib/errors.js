export const ERROR_TYPES = [
    "bad_request",
    "unauthorized",
    "forbidden",
    "not_found",
    "rate_limit",
    "offline",
];
export const ERROR_SURFACES = [
    "chat",
    "auth",
    "api",
    "stream",
    "database",
    "history",
    "vote",
    "document",
    "sandbox",
    "suggestions",
];
export const visibilityBySurface = {
    database: "log",
    chat: "response",
    auth: "response",
    stream: "response",
    api: "response",
    history: "response",
    vote: "response",
    document: "response",
    sandbox: "response",
    suggestions: "response",
};
export class ChatSDKError extends Error {
    constructor(errorCode, cause, metadata) {
        super();
        const [type, surface] = errorCode.split(":");
        this.type = type;
        this.cause = cause;
        this.surface = surface;
        this.message = getMessageByErrorCode(errorCode);
        this.statusCode = getStatusCodeByType(this.type);
        this.metadata = metadata;
    }
    toResponse() {
        const code = `${this.type}:${this.surface}`;
        const visibility = visibilityBySurface[this.surface];
        const { message, cause, statusCode, metadata } = this;
        if (visibility === "log") {
            console.error({
                code,
                message,
                cause,
            });
            return Response.json({ code: "", message: "Something went wrong. Please try again later." }, { status: statusCode });
        }
        return Response.json({ code, message, cause, ...(metadata && { metadata }) }, { status: statusCode });
    }
}
const STREAM_ERROR_PREFIX = "__HACKERAI_CHAT_SDK_ERROR__:";
const GENERIC_STREAM_ERROR_MESSAGE = "Something went wrong. Please try again later.";
const MALFORMED_STREAM_ERROR_MESSAGE = "Something went wrong while receiving the response. Please try again.";
function isErrorCode(value) {
    if (typeof value !== "string")
        return false;
    const [type, surface, extra] = value.split(":");
    return (extra === undefined &&
        ERROR_TYPES.includes(type) &&
        ERROR_SURFACES.includes(surface));
}
function createMalformedStreamError() {
    return new ChatSDKError("bad_request:stream", MALFORMED_STREAM_ERROR_MESSAGE);
}
/**
 * UI message streams only carry error text. Preserve the structured error
 * fields needed by the client for rate-limit actions when an error crosses a
 * durable Agent stream.
 */
export function serializeChatSDKErrorForStream(error) {
    const code = `${error.type}:${error.surface}`;
    const visibility = visibilityBySurface[error.surface];
    try {
        if (visibility !== "response") {
            return `${STREAM_ERROR_PREFIX}${JSON.stringify({
                code: "bad_request:stream",
                cause: GENERIC_STREAM_ERROR_MESSAGE,
            })}`;
        }
        return `${STREAM_ERROR_PREFIX}${JSON.stringify({
            code,
            cause: typeof error.cause === "string" ? error.cause : undefined,
            metadata: error.metadata,
        })}`;
    }
    catch {
        return typeof error.cause === "string" ? error.cause : error.message;
    }
}
export function deserializeChatSDKErrorFromStream(error) {
    if (error instanceof ChatSDKError)
        return error;
    if (!(error instanceof Error) ||
        !error.message.startsWith(STREAM_ERROR_PREFIX)) {
        return null;
    }
    try {
        const parsed = JSON.parse(error.message.slice(STREAM_ERROR_PREFIX.length));
        if (!isErrorCode(parsed.code))
            return createMalformedStreamError();
        return new ChatSDKError(parsed.code, typeof parsed.cause === "string" ? parsed.cause : undefined, parsed.metadata && typeof parsed.metadata === "object"
            ? parsed.metadata
            : undefined);
    }
    catch {
        return createMalformedStreamError();
    }
}
export function getMessageByErrorCode(errorCode) {
    if (errorCode.includes("database")) {
        return "An error occurred while executing a database query.";
    }
    switch (errorCode) {
        case "bad_request:api":
            return "The request couldn't be processed. Please check your input and try again.";
        case "unauthorized:auth":
            return "You need to sign in before continuing.";
        case "forbidden:auth":
            return "Your account does not have access to this feature.";
        case "rate_limit:chat":
            return "You have exceeded your maximum number of messages for the day. Please try again later.";
        case "bad_request:chat":
            return "The chat couldn't accept that message. Please try again.";
        case "not_found:chat":
            return "The requested chat was not found. Please check the chat ID and try again.";
        case "forbidden:chat":
            return "This chat belongs to another user. Please check the chat ID and try again.";
        case "unauthorized:chat":
            return "You need to sign in to view this chat. Please sign in and try again.";
        case "offline:chat":
            return "We're having trouble sending your message. Please check your internet connection and try again.";
        case "bad_request:stream":
            return "The model provider returned an error.";
        case "bad_request:sandbox":
            return "The computer attachment upload failed.";
        case "forbidden:stream":
            return "The model provider blocked this request.";
        case "not_found:document":
            return "The requested document was not found. Please check the document ID and try again.";
        case "forbidden:document":
            return "This document belongs to another user. Please check the document ID and try again.";
        case "unauthorized:document":
            return "You need to sign in to view this document. Please sign in and try again.";
        case "bad_request:document":
            return "The request to create or update the document was invalid. Please check your input and try again.";
        default:
            return "Something went wrong. Please try again later.";
    }
}
export function isNetworkStreamError(error) {
    if (error instanceof ChatSDKError)
        return error.type === "offline";
    if (!(error instanceof Error))
        return false;
    // User-initiated stops surface as AbortError — don't treat as network drop.
    if (error.name === "AbortError")
        return false;
    const msg = error.message.toLowerCase();
    return (msg.includes("failed to fetch") ||
        msg.includes("fetch failed") ||
        msg.includes("network") ||
        msg.includes("connection closed") ||
        msg.includes("error in input stream") ||
        msg.includes("load failed"));
}
function getStatusCodeByType(type) {
    switch (type) {
        case "bad_request":
            return 400;
        case "unauthorized":
            return 401;
        case "forbidden":
            return 403;
        case "not_found":
            return 404;
        case "rate_limit":
            return 429;
        case "offline":
            return 503;
        default:
            return 500;
    }
}
