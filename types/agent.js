const AGENT_APPROVAL_SANDBOX_SCOPE_VERSION = "agent-approval-sandbox-scope-v1";
const AGENT_APPROVAL_EXECUTION_SCOPE_VERSION = "agent-approval-execution-scope-v2";
export const getAgentApprovalConnectionSandboxIdentity = (connectionId) => {
    if (!connectionId || /[\u0000-\u001f]/.test(connectionId)) {
        throw new Error("Invalid sandbox connection ID");
    }
    return `connection:${connectionId}`;
};
const isAgentApprovalSandboxIdentity = (value) => value === "e2b" ||
    (typeof value === "string" &&
        value.startsWith("connection:") &&
        value.length > "connection:".length &&
        !/[\u0000-\u001f]/.test(value));
export const serializeSandboxScopedAgentApprovalTargetPrefix = ({ sandboxIdentity, workingDirectory, targetPrefix, }) => JSON.stringify([
    AGENT_APPROVAL_EXECUTION_SCOPE_VERSION,
    sandboxIdentity,
    workingDirectory ?? null,
    targetPrefix,
]);
export const parseSandboxScopedAgentApprovalTargetPrefix = (value) => {
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed) &&
            parsed.length === 3 &&
            parsed[0] === AGENT_APPROVAL_SANDBOX_SCOPE_VERSION &&
            isAgentApprovalSandboxIdentity(parsed[1]) &&
            typeof parsed[2] === "string") {
            return {
                sandboxIdentity: parsed[1],
                targetPrefix: parsed[2],
                version: 1,
            };
        }
        if (!Array.isArray(parsed) ||
            parsed.length !== 4 ||
            parsed[0] !== AGENT_APPROVAL_EXECUTION_SCOPE_VERSION ||
            !isAgentApprovalSandboxIdentity(parsed[1]) ||
            !(parsed[2] === null ||
                (typeof parsed[2] === "string" &&
                    parsed[2].length > 0 &&
                    !/[\u0000-\u001f]/.test(parsed[2]))) ||
            typeof parsed[3] !== "string") {
            return null;
        }
        return {
            sandboxIdentity: parsed[1],
            ...(parsed[2] === null ? {} : { workingDirectory: parsed[2] }),
            targetPrefix: parsed[3],
            version: 2,
        };
    }
    catch {
        return null;
    }
};
export const getAgentApprovalTargetPrefixForSandbox = ({ persistedTargetPrefix, sandboxIdentity, workingDirectory, }) => {
    const scoped = parseSandboxScopedAgentApprovalTargetPrefix(persistedTargetPrefix);
    if (!scoped || scoped.sandboxIdentity !== sandboxIdentity)
        return null;
    // Version 1 grants predate working-directory scoping. They remain safe for
    // contexts without an active project folder, but must not cross into one.
    if (scoped.version === 1) {
        return workingDirectory === undefined ? scoped.targetPrefix : null;
    }
    return scoped.workingDirectory === workingDirectory
        ? scoped.targetPrefix
        : null;
};
const AGENT_TOOL_APPROVAL_OPERATIONS = [
    "terminal_execute",
    "terminal_interact",
    "file_write",
    "file_append",
    "file_edit",
];
export const isAgentToolApprovalOperation = (value) => typeof value === "string" &&
    AGENT_TOOL_APPROVAL_OPERATIONS.includes(value);
export const getAgentToolApprovalPromptKind = (operation) => {
    if (!operation)
        return undefined;
    if (operation === "terminal_execute" || operation === "terminal_interact") {
        return "terminal";
    }
    return "file";
};
export const getAgentToolApprovalPromptTitle = ({ operation, fallback, }) => {
    if (operation === "terminal_execute") {
        return "Allow HackerAI to run this terminal command?";
    }
    if (operation === "terminal_interact") {
        return "Allow HackerAI to interact with this terminal session?";
    }
    if (operation === "file_write") {
        return "Allow HackerAI to create this file?";
    }
    if (operation === "file_append") {
        return "Allow HackerAI to append to this file?";
    }
    if (operation === "file_edit") {
        return "Allow HackerAI to edit this file?";
    }
    return fallback;
};
export const getAgentToolApprovalPromptDetail = ({ operation, fallback, }) => {
    const kind = getAgentToolApprovalPromptKind(operation);
    if (kind === "terminal") {
        return "Approve to continue, or deny to stop this command.";
    }
    if (kind === "file") {
        return "Approve to continue, or deny to stop this file change.";
    }
    return fallback;
};
export const AGENT_TOOL_APPROVAL_PROTOCOL_VERSION = 2;
