# Putz-App

Gemeinsamer Putzplan für Laura (iPhone) und Jonas (Android). Web-App (PWA), die man auf den Startbildschirm legt. Daten und Live-Sync über Supabase.

## Funktionen
- Gruppe (z. B. „Die Steppers“) gründen, Partner per Einladungscode beitreten
- Bereiche und Aufgaben ohne Limit, mit Person und Turnus
- Übersicht nach Fälligkeit, nach rechts wischen = erledigt (mit Rückgängig)
- Kalender (erledigt / geplant / überfällig), Statistik nach Person und Bereich
- Urlaubsmodus, Dark Mode, Live-Sync zwischen den Handys

## Einrichtung
1. In Supabase ein Projekt anlegen, im **SQL Editor** den Inhalt von `supabase/schema.sql` ausführen.
2. `.env.local` anlegen:
   ```
   VITE_SUPABASE_URL=https://<projekt>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```
3. `npm install` und `npm run dev` (lokal) bzw. `npm run build` (Ausgabe in `dist/`).

## Auf dem Handy installieren
- **iPhone (Safari):** Seite öffnen → Teilen → „Zum Home-Bildschirm“.
- **Android (Chrome):** Seite öffnen → Menü ⋮ → „App installieren“.
