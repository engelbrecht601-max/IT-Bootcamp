#!/usr/bin/env bash
# Zeigt der Workshop-Leitung, was an einem Arbeitsplatz gerade los ist: nächster Schritt, Anforderungen,
# offene Sitzungen und die letzten Wortwechsel mit Claude. Liest nur, kostet keine Tokens.
#   cd deploy && ./platz.sh lennard          sucht den Namen in allen laufenden Gruppen
#   ./platz.sh 4 lennard                     nur in Gruppe 4
#   ./platz.sh 4 lennard 30                  die letzten 30 statt 14 Wortwechsel
set -uo pipefail
cd "$(dirname "$0")"
groups=()
if [[ "${1:-}" =~ ^[1-9]$ ]]; then groups=("$1"); shift; fi
name="${1:?Aufruf: ./platz.sh [Gruppe] <Name> [Anzahl Wortwechsel]}"
turns="${2:-14}"
[ ${#groups[@]} -eq 0 ] && mapfile -t groups < <(docker ps --format '{{.Names}}' | sed -n 's/^aifactory-gruppe\([0-9]\)-1$/\1/p' | sort -n)
found=0
for n in "${groups[@]}"; do
  out=$(docker exec -i -u node "aifactory-gruppe$n-1" node --input-type=module - "$name" "$turns" < lib/platz.mjs 2>&1)
  if [ $? -eq 0 ]; then echo "Gruppe $n"; printf '%s\n' "$out"; found=1; elif [ ${#groups[@]} -eq 1 ]; then printf '%s\n' "$out"; fi
done
[ "$found" = 1 ] || { [ ${#groups[@]} -eq 1 ] || echo "Kein Arbeitsplatz „$name“ in den laufenden Gruppen (${groups[*]:-keine})."; exit 1; }
