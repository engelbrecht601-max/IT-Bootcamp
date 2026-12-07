---
description: Arbeit aller Gruppen sichern (Bundles und Volumes)
---
Sichere die Arbeit der laufenden Gruppen, ohne etwas zu löschen und ohne nach GitHub zu schieben:

1. In `/srv/aifactory/repo/deploy`: `./collect.sh` (Bundles und Branches im Host-Repo).
2. Je Gruppe das Home-Volume als Archiv nach `/srv/aifactory/sammlung/<Datum>_volumes/homeN.tar.gz`: `docker exec aifactory-gruppeN-1 tar -C /home/node --exclude=node_modules --exclude=.cache --exclude=.npm -czf - . > …`, danach mit `gzip -t` prüfen.

Melde, wohin gesichert wurde, wie viele Commits und Arbeitsplätze je Gruppe, und was `collect.sh` als nicht committet oder als rotes `pnpm check` gemeldet hat.
