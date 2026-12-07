#!/usr/bin/env bash
# Legt deploy/.env aus .env.example an und füllt leere code-server-Passwörter mit Zufallswerten.
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || cp .env.example .env
for n in 1 2 3 4 5; do
  if grep -q "^GRUPPE${n}_PASSWORD=$" .env; then
    pw=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)
    sed -i "s/^GRUPPE${n}_PASSWORD=$/GRUPPE${n}_PASSWORD=${pw}/" .env
  fi
done
grep -q '^LEITUNG_PASSWORD=' .env || printf '\n# Leitungsterminal\nLEITUNG_PASSWORD=\n' >> .env
if grep -q '^LEITUNG_PASSWORD=$' .env; then
  pw=$(openssl rand -base64 36 | tr -d '/+=' | cut -c1-28)
  sed -i "s/^LEITUNG_PASSWORD=$/LEITUNG_PASSWORD=${pw}/" .env
fi
grep -q '^DOCKER_GID=' .env || echo "DOCKER_GID=$(stat -c %g /var/run/docker.sock 2>/dev/null || echo 988)" >> .env
chmod 600 .env
echo "✓ deploy/.env bereit. Noch eintragen: ACME_EMAIL, ANTHROPIC_API_KEY oder CLAUDE_CODE_OAUTH_TOKEN, ggf. GIT_PUSH_TOKEN."
grep -E '^(GRUPPE._|LEITUNG_)PASSWORD=' .env
