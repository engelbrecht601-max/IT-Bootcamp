---
description: Server für einen Workshoptag hochfahren und prüfen
---
Fahre den Workshop hoch und prüfe ihn, in `/srv/aifactory/repo/deploy`:

1. `docker compose start`, dann `docker start aifactory-gruppe5-1`.
2. `./check-auth.sh` und `./status.sh`.
3. Startseite, `/case.html` und die Editor-Adressen der Gruppen mit `curl` von außen prüfen.
4. Musterlösung: `/srv/aifactory/musterloesung/app/live.sh 5`.

Melde je Gruppe: läuft, Claude antwortet, wer angemeldet ist und ob dort noch Arbeit von einem früheren Workshop liegt. Liegt alte Arbeit dort, sag, dass die Gruppe vor dem nächsten Workshop gesichert und neu aufgesetzt werden muss, und frag, ob du das tun sollst.
