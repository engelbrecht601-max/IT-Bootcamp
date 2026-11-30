#!/usr/bin/env bash
# Galerie zum Abschluss: zeigt die freigegebene Oberfläche jeder Gruppe unter https://app-gruppe<N>.<DOMAIN>/
# und alle nebeneinander unter https://<DOMAIN>/galerie.html.
#   cd deploy && ./galerie.sh            Vorschau in allen laufenden Gruppen starten
#   ./galerie.sh 1 3                     nur Gruppe 1 und 3
#   ./galerie.sh stop                    alle wieder beenden
# Gestartet wird die Vorschau im Gruppenstand (~/workspace, Port 5173), also mit allem, was geprüft und
# freigegeben ist. An den Arbeitsplätzen ändert das nichts; deren Vorschauen laufen auf 5174 und höher.
# Achtung: app-gruppe<N> ist ohne Passwort erreichbar. Die Akten sind erfunden, die Oberflächen der Gruppen
# sind dann aber für jeden mit dem Link sichtbar.
set -uo pipefail
cd "$(dirname "$0")"

stop=0
groups=()
for a in "$@"; do
  case "$a" in
    stop) stop=1 ;;
    [1-9]) groups+=("$a") ;;
    *) echo "Unbekanntes Argument: $a (erlaubt: Gruppennummern, stop)"; exit 2 ;;
  esac
done
[ ${#groups[@]} -eq 0 ] && mapfile -t groups < <(docker compose ps --services --status running | sed -n 's/^gruppe//p' | sort -n)
domain=$(sed -n 's/^DOMAIN=//p' .env 2>/dev/null)

for n in "${groups[@]}"; do
  svc="gruppe$n"
  docker compose exec -T -u node "$svc" pkill -f '^node scripts/preview.mjs --galerie' </dev/null >/dev/null 2>&1
  if [ "$stop" = 1 ]; then echo "○ Gruppe $n · Vorschau beendet"; continue; fi
  docker compose exec -T -d -u node -e PORT=5173 -e BOOTCAMP_ADMIN=1 -w /home/node/workspace "$svc" node scripts/preview.mjs --galerie </dev/null
  ok=""
  for _ in $(seq 1 15); do
    code=$(docker compose exec -T "$svc" curl -s -o /dev/null -m 20 -w '%{http_code}' http://127.0.0.1:5173/ </dev/null 2>/dev/null)
    [ "$code" = 200 ] && { ok=1; break; }
    sleep 1
  done
  if [ -n "$ok" ]; then echo "✓ Gruppe $n · https://app-gruppe$n.${domain:-<DOMAIN>}/"; else echo "✗ Gruppe $n · Vorschau antwortet nicht"; fi
done
[ "$stop" = 1 ] || echo "Alle nebeneinander: https://${domain:-<DOMAIN>}/galerie.html?gruppen=$(IFS=,; echo "${groups[*]}")"
