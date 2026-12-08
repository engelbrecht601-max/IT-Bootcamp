---
description: Wer steht wo, wer hängt, wie ausgelastet ist der Server
---
Führe in `/srv/aifactory/repo/deploy` aus: `./status.sh` und `docker stats --no-stream --format "{{.Name}} {{.MemUsage}} {{.PIDs}}"`.

Antworte mit einem Satz zur Gesamtlage, dann einer Tabelle je Person (Gruppe, Person, Station, Level, fertig, Schritt, Auffälliges). Darunter höchstens drei Punkte: zu wem die Leitung jetzt gehen sollte und warum. Zeiten in deutscher Zeit. Erwähne den Server nur, wenn ein Container über 6 GB liegt oder nicht läuft.
