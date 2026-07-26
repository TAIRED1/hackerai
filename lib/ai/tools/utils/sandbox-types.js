/**
 * Type guard to check if a sandbox is a CentrifugoSandbox
 * using the `sandboxKind` discriminant field.
 */
export function isCentrifugoSandbox(sandbox) {
    return (sandbox !== null &&
        "sandboxKind" in sandbox &&
        sandbox.sandboxKind === "centrifugo");
}
/**
 * Type guard to check if a sandbox is an E2B Sandbox.
 *
 * Any non-Centrifugo sandbox is treated as E2B. PTY availability should be
 * checked at the call site via `sandbox.pty`, not in this discriminator.
 */
export function isE2BSandbox(sandbox) {
    if (sandbox === null)
        return false;
    if (isCentrifugoSandbox(sandbox))
        return false;
    return true; // any non-Centrifugo sandbox is E2B
}
/**
 * Get the sandbox as the common interface type.
 * The `as unknown as` cast is necessary because E2B's Sandbox is an external
 * type with a structurally incompatible interface (e.g. different method
 * signatures, extra properties). Both sandbox implementations satisfy
 * CommonSandboxInterface at runtime, but TypeScript cannot verify this
 * structurally across the external type boundary.
 */
export function asCommonSandbox(sandbox) {
    return sandbox;
}
