/**
 * Build the Centrifugo channel name for a single local/desktop sandbox
 * connection. The `#` segment keeps Centrifugo's user-limited channel check,
 * while the random connection id prevents same-user agents from sharing one
 * command stream.
 */
export function sandboxConnectionChannel(userId, connectionId) {
    return `sandbox:connection:${connectionId}#${userId}`;
}
