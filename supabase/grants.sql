-- Zugriffsrechte für angemeldete Benutzer (die Zeilen-Regeln oben schränken weiter ein)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.households, public.profiles, public.areas, public.tasks, public.completions to authenticated;
