#!/usr/bin/env bash
# Run in the foreground by default, or manage a background user service on Linux.
set -euo pipefail
unit=learn-breezyvoice
case "${1:-}" in
  --stop) exec systemctl --user stop "$unit" ;;
  --background|'') ;;
  *) echo "Usage: $0 [--background|--stop]" >&2; exit 1 ;;
esac

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
BREEZYVOICE_DIR="${BREEZYVOICE_DIR:-$HOME/git/libs/BreezyVoice}"
if [[ ! -x "$BREEZYVOICE_DIR/server.sh" ]]; then
  echo "ERROR: $BREEZYVOICE_DIR/server.sh not found (set BREEZYVOICE_DIR in config.env)" >&2
  exit 1
fi

# Uvicorn only binds after loading the model. Catch conflicts before allocating GPU memory.
url="http://127.0.0.1:$BREEZYVOICE_PORT"
if (exec 3<>"/dev/tcp/127.0.0.1/$BREEZYVOICE_PORT") 2>/dev/null; then
  echo "ERROR: $url is in use. If another service owns it, change BREEZYVOICE_PORT" >&2
  echo "and OPENAI_TTS_BASE_URL in $CONFIG_FILE and restart the dev stack." >&2
  exit 1
fi

echo "Starting BreezyVoice on $url ..."
cd "$BREEZYVOICE_DIR"
if [[ ${1:-} != --background ]]; then
  exec bash server.sh "$BREEZYVOICE_PORT"
fi

systemd-run --user --unit="$unit" --collect "$PWD/server.sh" "$BREEZYVOICE_PORT"
for ((i = 0; i < 120; i++)); do
  systemctl --user is-active --quiet "$unit" || break
  if curl -fs --max-time 2 "$url/v1/models" >/dev/null; then
    echo "BreezyVoice ready at $url"
    exit 0
  fi
  sleep 1
done
echo "BreezyVoice did not become ready. Check journalctl --user -u $unit" >&2
exit 1
