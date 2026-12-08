#!/usr/bin/env bash
# Token-Bericht für die Workshop-Leitung: was die Gruppen an einem Tag verbraucht haben, je Gruppe, Modell,
# Rolle, Stunde und Platz. Liest nur die Sitzungsprotokolle in den Containern, kostet keine Tokens.
#   cd deploy && ./usage.sh                 heute (UTC-Datum), alle laufenden Gruppen
#   ./usage.sh 2026-12-04                   ein bestimmter Tag
#   ./usage.sh 2026-12-04 1 3               nur Gruppe 1 und 3
# Vor dem Zurücksetzen einer Gruppe aufrufen: Mit dem Volume sind auch die Protokolle weg.
set -uo pipefail
cd "$(dirname "$0")"
day=$(date -u +%Y-%m-%d)
groups=()
for a in "$@"; do
  case "$a" in
    [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]) day="$a" ;;
    [1-9]) groups+=("$a") ;;
    *) echo "Unbekanntes Argument: $a (erlaubt: Datum JJJJ-MM-TT, Gruppennummern)"; exit 2 ;;
  esac
done
[ ${#groups[@]} -eq 0 ] && mapfile -t groups < <(docker ps --format '{{.Names}}' | sed -n 's/^aifactory-gruppe\([0-9]\)-1$/\1/p' | sort -n)
[ ${#groups[@]} -eq 0 ] && { echo "Keine Gruppe läuft. Erst hochfahren: docker compose start"; exit 1; }
echo "Token-Verbrauch am $day · Gruppen ${groups[*]}"
for n in "${groups[@]}"; do
  docker exec -i -u node "aifactory-gruppe$n-1" node --input-type=module - "$day" < lib/usage-collect.mjs 2>/dev/null
done | python3 lib/usage-report.py
