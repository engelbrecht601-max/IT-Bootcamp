---
description: Arbeit sichern und alle Workshop-Container stoppen
---
Erst sichern wie bei `/sichern`, dann die Galerie beenden (`./galerie.sh stop`), dann die Gruppen stoppen: `docker stop aifactory-gruppe1-1 aifactory-gruppe2-1 aifactory-gruppe3-1 aifactory-gruppe4-1 aifactory-gruppe5-1`.

Frag danach, ob auch die Website und dieses Leitungsterminal aus sollen. Erst bei Ja: `docker stop aifactory-caddy-1`, und für das Terminal selbst von der Leitung per SSH `docker stop aifactory-leitung-1`; sag dazu, dass diese Sitzung dann endet. Lösche nichts.
