---
description: Frage zum Case, zum Ablauf oder zu einem Begriff
argument-hint: <deine Frage>
---

Die Person fragt: $ARGUMENTS

Beantworte das nicht selbst. Ruf den Subagenten `erklaerer` im Vordergrund auf (Parameter `run_in_background: false`). Gib ihm die Frage wörtlich und vollständig mit und dazu den Task dieses Arbeitsplatzes.

- Während er arbeitet, sagst du höchstens: „Der Erklärer schaut nach.“ Er ist nicht die Fachperson, nenn ihn nicht so.
- Sobald seine Antwort da ist, gibst du sie **wörtlich und vollständig** wieder: kein Zusammenfassen, kein Kürzen, kein Umformulieren, nichts davor und nichts dahinter. Verweise die Person nicht noch einmal auf `/erklaer`.
- Ist die Frage leer, frag die Person in einem Satz, was sie wissen möchte.
- Der laufende Schritt bleibt, wo er ist: Du änderst keine Datei und führst nicht `pnpm next` aus.
