#!/usr/bin/env bash
# Wrapper for `skaffold dev` that makes the local dev stack reliable on a
# machine that runs several k3d clusters / projects at once.
#
#   - pin every kubectl / skaffold call to the k3d-learn-dev context
#   - ensures the cluster exists and is running
#   - clears stale port-forwards left over from previous runs
#   - applies dev secrets from the environment
#   - runs `skaffold dev`, and supervises a port-forward for learn-api on 127.0.0.1:4051
#     skaffold mis-detects 4051 as "in use" because the host nginx-proxy binds it on the
#     LAN interface, and the forward is re-created whenever skaffold redeploys the pod
#   - on exit, tears everything down so nothing is orphaned

set -euo pipefail

CLUSTER="learn-dev"
CONTEXT="k3d-${CLUSTER}"
API_PORT=4051
# Matches only this project's kubectl port-forward processes.
PF_PATTERN="kubectl --context ${CONTEXT} port-forward"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOLS_DIR="$(dirname "$SCRIPT_DIR")"

SKAFFOLD_PID=""
SUPERVISOR_PID=""

log()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
err()  { printf '\n\033[1;31m!! %s\033[0m\n' "$*" >&2; }

cleanup() {
    trap - SIGINT SIGTERM EXIT
    echo
    log "Shutting down..."

    # Stop the port-forward supervisor and any forwards it (re)started.
    [ -n "$SUPERVISOR_PID" ] && kill "$SUPERVISOR_PID" 2>/dev/null || true
    pkill -f "$PF_PATTERN" 2>/dev/null || true

    # Stop skaffold (it cleans up its own deploys + forwards on SIGTERM).
    if [ -n "$SKAFFOLD_PID" ] && kill -0 "$SKAFFOLD_PID" 2>/dev/null; then
        kill "$SKAFFOLD_PID" 2>/dev/null || true
        wait "$SKAFFOLD_PID" 2>/dev/null || true
    fi
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# --- Preflight ---------------------------------------------------------------
need() { command -v "$1" >/dev/null 2>&1 || { err "'$1' is not installed or not on PATH"; exit 1; }; }
need docker; need kubectl; need skaffold; need k3d

if ! docker info >/dev/null 2>&1; then
    err "Docker is not running. Start Docker and try again."
    exit 1
fi

# Warn if inotify/max_user_instances may be too low.
INOTIFY_MIN=512
inotify_instances="$(cat /proc/sys/fs/inotify/max_user_instances 2>/dev/null || echo 0)"
if [ "$inotify_instances" -lt "$INOTIFY_MIN" ]; then
    err "fs.inotify.max_user_instances is ${inotify_instances} (recommended >= ${INOTIFY_MIN})."
    echo "   Pods may crash-loop with 'Too many open files'. Raise it persistently with:" >&2
    echo "     echo 'fs.inotify.max_user_instances=1024' | sudo tee /etc/sysctl.d/99-inotify-instances.conf && sudo sysctl --system" >&2
    echo "" >&2
fi

# Ensure the cluster exists and its API server is reachable.
if ! kubectl --context "$CONTEXT" get --raw='/readyz' >/dev/null 2>&1; then
    if k3d cluster list 2>/dev/null | grep -qE "^${CLUSTER}([[:space:]]|$)"; then
        log "Cluster '$CLUSTER' is stopped — starting it"
        k3d cluster start "$CLUSTER"
    else
        log "Cluster '$CLUSTER' not found — creating it"
        k3d cluster create "$CLUSTER" --api-port 6550 --servers 1 --agents 0
    fi
    log "Waiting for cluster API to be ready..."
    for _ in {1..60}; do
        kubectl --context "$CONTEXT" get --raw='/readyz' >/dev/null 2>&1 && break
        sleep 2
    done
    kubectl --context "$CONTEXT" get --raw='/readyz' >/dev/null 2>&1 || {
        err "Cluster '$CLUSTER' did not become ready. See: docs/K3D_SETUP.md"
        exit 1
    }
fi

# --- Clear stale port-forwards from a previous run ---------------------------
if pgrep -f "$PF_PATTERN" >/dev/null 2>&1; then
    log "Clearing stale port-forwards from a previous run"
    pkill -f "$PF_PATTERN" 2>/dev/null || true
    sleep 1
fi

# --- Dev secrets -------------------------------------------------------------
log "Applying dev secrets from environment"
kubectl --context "$CONTEXT" create secret generic learn-api-secrets \
    --from-literal=AZURE_TTS_SUBSCRIPTION_KEY="${AZURE_TTS_SUBSCRIPTION_KEY:-dev}" \
    --from-literal=AZURE_TTS_REGION="${AZURE_TTS_REGION:-dev}" \
    --from-literal=S3_URL="${S3_URL:-https://dev.r2.cloudflarestorage.com}" \
    --from-literal=S3_ACCESS_KEY_ID="${S3_ACCESS_KEY_ID:-dev}" \
    --from-literal=S3_SECRET_ACCESS_KEY="${S3_SECRET_ACCESS_KEY:-dev}" \
    --dry-run=client -o yaml | kubectl --context "$CONTEXT" apply -f - >/dev/null

# --- Start skaffold ----------------------------------------------------------
log "Starting skaffold (context: $CONTEXT)"
skaffold dev -f "$TOOLS_DIR/skaffold.basic.yaml" \
    --kube-context "$CONTEXT" --cache-artifacts=true &
SKAFFOLD_PID=$!

# --- Wait for learn-api, then supervise its port-forward ---------------------
log "Waiting for learn-api service..."
for _ in {1..120}; do
    kill -0 "$SKAFFOLD_PID" 2>/dev/null || { err "Skaffold exited before learn-api was ready"; exit 1; }
    eps="$(kubectl --context "$CONTEXT" get endpoints learn-api \
        -o jsonpath='{.subsets[*].addresses[*].ip}' 2>/dev/null || true)"
    [ -n "$eps" ] && { log "learn-api is ready"; break; }
    sleep 2
done

# Re-establish the forward whenever skaffold redeploys learn-api (which drops it).
(
    while kill -0 "$SKAFFOLD_PID" 2>/dev/null; do
        kubectl --context "$CONTEXT" port-forward --address 127.0.0.1 \
            "service/learn-api" "${API_PORT}:${API_PORT}" >/dev/null 2>&1 || true
        sleep 2
    done
) &
SUPERVISOR_PID=$!

cat <<EOF

=== learn-chinese dev stack (Ctrl-C to stop) ===
learn-api:        http://127.0.0.1:4051
api-test-helper:  http://127.0.0.1:4052
postgres:         127.0.0.1:5433
frontend:         run \`pnpm dev:web:run\` in another terminal
================================================
EOF

wait "$SKAFFOLD_PID"
