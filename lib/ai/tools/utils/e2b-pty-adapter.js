/**
 * E2B PTY adapter.
 *
 * Wraps E2B's callback-style `sandbox.pty.create({onData, cols, rows, ...})`
 * into a listener-set based handle that higher-level code (PtySessionManager,
 * run_terminal_cmd action dispatch) can consume without thinking about E2B
 * internals. Every byte chunk emitted by E2B fans out to all subscribed
 * listeners; `exited` is a single memoized promise resolved from the E2B
 * handle's `wait()`.
 */
// ── Implementation ──────────────────────────────────────────────────
const LOG_PREFIX = "[e2b-pty-adapter]";
// Disable the SDK's per-RPC deadline. Lifetime is owned by PtySessionManager
// (idle + max-lifetime timers). Without this, the default RPC timeout (~60s)
// rejects pty.create / handle.wait while the process is still healthy in the
// sandbox, leaving the manager to mark the session as exitedNaturally.
const PTY_NO_TIMEOUT_MS = 0;
export async function createE2BPtyHandle(sandbox, opts) {
    const pty = sandbox.pty;
    const listeners = new Set();
    const onData = (data) => {
        // Snapshot to tolerate listener churn (unsubscribe during iteration).
        const snapshot = Array.from(listeners);
        for (const listener of snapshot) {
            try {
                listener(data);
            }
            catch (err) {
                console.error(`${LOG_PREFIX} listener threw:`, err);
            }
        }
    };
    const handle = await pty.create({
        cols: opts.cols,
        rows: opts.rows,
        cwd: opts.cwd,
        envs: opts.envs,
        onData,
        timeoutMs: PTY_NO_TIMEOUT_MS,
    });
    const pid = handle.pid;
    // Kick off wait() immediately so `exited` resolves exactly once and all
    // consumers share the same resolution. Any rejection is normalized to
    // {exitCode: null} with a structured log — the error is surfaced, not
    // swallowed silently.
    const exited = handle
        .wait({ timeoutMs: PTY_NO_TIMEOUT_MS })
        .then((result) => ({
        exitCode: typeof result?.exitCode === "number" ? result.exitCode : null,
    }))
        .catch((err) => {
        console.error(`${LOG_PREFIX} pty wait() rejected for pid=${pid}:`, err);
        return { exitCode: null };
    });
    return {
        pid,
        sendInput(bytes) {
            return pty.sendInput(pid, bytes);
        },
        async resize(cols, rows) {
            await pty.resize(pid, { cols, rows });
        },
        async kill() {
            // E2B's `pty.kill` returns a boolean — `false` when the PTY was not
            // found (already exited, wrong pid, torn-down sandbox). Surface that
            // as an error so callers don't see a silent success.
            const killed = await pty.kill(pid);
            if (!killed) {
                throw new Error(`Failed to kill PTY process: pid=${pid}`);
            }
        },
        onData(cb) {
            listeners.add(cb);
            return () => {
                listeners.delete(cb);
            };
        },
        get exited() {
            return exited;
        },
    };
}
