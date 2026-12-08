#!/usr/bin/env bash
# Startet das Leitungsterminal: derselbe Editor im Browser wie bei den Gruppen, aber für die Referenten.
# Jedes Terminal fragt einmal nach dem Namen (höchstens LEITUNG_MAX verschiedene) und öffnet dann Claude
# Code mit der Anleitung für die Leitungsrolle. Der Container sieht /srv/aifactory und den Docker-Socket
# des Hosts, kann also alles, was die Leitung per SSH könnte.
# Die Anleitung, die Kurzbefehle und das Befehlsprotokoll liegen in $AIFACTORY_DIR/leitung auf dem Host,
# bewusst außerhalb des Repos: Sonst gälten dort die Regeln und Hooks für die Teilnehmenden.
set -euo pipefail

: "${PASSWORD:?LEITUNG_PASSWORD in deploy/.env setzen (./init-env.sh erzeugt eins)}"
ROOT="${AIFACTORY_DIR:-/srv/aifactory}"
SRC="${LEITUNG_SRC:-$ROOT/repo/deploy/leitung}"
DESK="$ROOT/leitung"
[ -d "$SRC" ] || { echo "✗ $SRC fehlt. Ist $ROOT eingebunden und das Repo aktuell?"; exit 1; }

# Leere Variablen aus compose.yaml gelten für Claude Code als gesetzt. Weg damit, sonst überdeckt ein
# leerer API-Key das Abo-Token.
for v in ANTHROPIC_API_KEY CLAUDE_CODE_OAUTH_TOKEN ANTHROPIC_MODEL; do
  if [ -z "${!v:-}" ]; then unset "$v"; fi
done

# Arbeitsplatz der Leitung bei jedem Start aus dem Repo erneuern; das Protokoll bleibt.
mkdir -p "$DESK/log"
rm -rf "$DESK/.claude" "$DESK/bin" "$DESK/.vscode"
cp -r "$SRC/.claude" "$SRC/bin" "$SRC/.vscode" "$DESK/"
cp "$SRC/CLAUDE.md" "$DESK/CLAUDE.md"

git config --global --replace-all safe.directory '*'
git config --global user.name "Workshop-Leitung"
git config --global user.email "leitung@${DOMAIN:-localhost}"
if [ -s /opt/leitung/git-credentials ]; then
  git config --global credential.helper "store --file /opt/leitung/git-credentials"
fi

if ! docker version --format '{{.Server.Version}}' >/dev/null 2>&1; then
  echo "! Kein Zugriff auf Docker. DOCKER_GID in deploy/.env prüfen: stat -c %g /var/run/docker.sock"
fi

# Claude Code ist vorab angemeldet und startet ohne Onboarding und Vertrauens-Dialog.
node "$ROOT/repo/scripts/seed-claude.mjs" "$DESK"

CS_SETTINGS="$HOME/.local/share/code-server/User/settings.json"
mkdir -p "$(dirname "$CS_SETTINGS")"
node -e '
  const fs = require("fs");
  const file = process.argv[1];
  let current = {};
  try { current = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  fs.writeFileSync(file, JSON.stringify({
    ...current,
    "workbench.startupEditor": "none",
    "terminal.integrated.defaultLocation": "editor",
    "terminal.integrated.initialHint": false,
    "chat.disableAIFeatures": true,
    "workbench.secondarySideBar.defaultVisibility": "hidden",
    "task.allowAutomaticTasks": "on",
  }, null, 2) + "\n");
' "$CS_SETTINGS"

# Jedes neue Terminal startet die Anmeldung. Nicht in Claude-Sessions (CLAUDECODE). Wieder aufrufen mit: start
sed -i '/# >>> leitung-start >>>/,/# <<< leitung-start <<</d' "$HOME/.bashrc" 2>/dev/null || true
cat >> "$HOME/.bashrc" <<RC
# >>> leitung-start >>>
export AIFACTORY_DIR="$ROOT"
alias start='node "$DESK/bin/start.mjs"'
export CLAUDE_CODE_IDE_SKIP_AUTO_INSTALL=1
export DISABLE_AUTOUPDATER=1
if [[ \$- == *i* ]] && [ -z "\${CLAUDECODE:-}" ] && [ -z "\${LEITUNG_STARTED:-}" ]; then
  export LEITUNG_STARTED=1
  node "$DESK/bin/start.mjs"
  echo 'Zurück ins Leitungsterminal: start'
fi
# <<< leitung-start <<<
RC

exec code-server \
  --bind-addr 0.0.0.0:8080 \
  --auth password \
  --disable-telemetry \
  --disable-update-check \
  --disable-workspace-trust \
  "$DESK"
