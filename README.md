# fitapp – Mein Trainingsbuch

Training, Laufen, To-dos, Gewicht und Essen mit Punkten, Leveln und einer Pixel-Katze. Installierbare Web-App (PWA) für das iPhone, Daten in Supabase, Hosting bei Vercel.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/data` | Datentypen, Speicher auf dem Gerät, Abgleich mit Supabase |
| `src/domain` | Rechenregeln: Punkte, Serie, Bestwerte, Pläne, Läufe |
| `src/views`, `src/dialogs` | Seiten und Fenster als HTML-Vorlagen |
| `src/actions` | Was ein Knopf tut. `data-a` im HTML nennt die Aktion aus `actions/index.ts` |
| `src/ui` | Darstellung, Fenster, Themen, Katze, Diagramme |
| `src/styles` | Gestaltung |
| `src/sw.ts` | Service Worker: speichert nur die Dateien der App, nie Daten |
| `supabase/migrations` | Tabelle und Zugriffsregeln |
| `tests` | Tests im echten Browser gegen ein nachgestelltes Supabase |

Vite und TypeScript, ohne UI-Framework. Einzige Laufzeit-Abhängigkeit ist `@supabase/supabase-js`.

## Einrichten

Voraussetzung: Node.js 22.12 oder neuer.

1. `npm ci`
2. Supabase: SQL aus `supabase/migrations` ausführen (Dashboard > SQL Editor).
3. Supabase: unter Authentication > Users das eigene Konto anlegen (*Add user*, *Auto Confirm User*).
4. Supabase: unter Authentication > Sign In / Providers *Allow new users to sign up* ausschalten.
5. `.env.example` nach `.env.local` kopieren und ausfüllen.
6. `npm run dev`

Ohne Umgebungsvariablen läuft die App im lokalen Modus: keine Anmeldung, alles bleibt im Browser.

## Umgebungsvariablen

| Name | Inhalt |
| --- | --- |
| `VITE_SUPABASE_URL` | Adresse des Supabase-Projekts |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Öffentlicher Schlüssel (`sb_publishable_…`) |

Beide Werte landen im Browser und dürfen öffentlich sein. Den Schutz übernehmen die Zugriffsregeln. Ein `secret`- oder `service_role`-Schlüssel gehört niemals hierher.

## Daten und Zugriffsregeln

Eine Tabelle `entries` mit einer Zeile je Eintrag (`user_id`, `collection`, `id`, `data` als JSON). Row Level Security ist aktiv, und vier Regeln (lesen, anlegen, ändern, löschen) erlauben nur Zeilen mit `user_id = auth.uid()`. Ohne Anmeldung gibt es keinen Zugriff.

Die Funktion `merge_entry` führt Teiländerungen in der Datenbank zusammen, damit zwei Geräte sich nicht gegenseitig überschreiben. Sie läuft mit den Rechten des Nutzers, die Regeln gelten also auch dort.

Auf dem Gerät liegt eine Kopie der eigenen Einträge in `localStorage`, damit die App ohne Netz funktioniert. Beim Abmelden wird sie gelöscht.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Typprüfung und Build nach `dist` |
| `npm run lint` | ESLint |
| `npm test` | alle Tests, braucht Chrome oder Edge |
| `npm test -- runs streak` | einzelne Tests |

`widths` meldet zwei Stellen, die es im Original genauso gibt: Bei 320 px Breite sind die Wochentage im To-do 36 px breit.

## Vercel

Automatische Deployments von `main` sind noch ausgeschaltet (`git.deploymentEnabled` in `vercel.json`). Den Eintrag entfernen, sobald die Umgebungsvariablen gesetzt sind.

`vercel.json` enthält alles Nötige: Build `npm run build`, Ausgabe `dist`, Sicherheits-Header. Node.js-Version 26.x (mindestens 22.12) in den Projekteinstellungen. Die *Vercel Authentication* unter Deployment Protection muss für die Produktionsadresse aus sein, sonst verlangt Vercel vor der App eine eigene Anmeldung und die Installation auf dem iPhone scheitert. Beide Umgebungsvariablen für *Production* und *Preview* eintragen, vor dem ersten Build, denn sie werden fest eingebaut.

## Auf dem iPhone installieren

Adresse in Safari öffnen, Teilen, „Zum Home-Bildschirm“.

## Lizenzen

Schrift in `src/assets`: SIL Open Font License, siehe `OFL.txt`.
