-- A course can have a code beside its name (MATH 121, BIO 101). Optional; the name is what every course has.
alter table public.courses add column code text check (code is null or length(btrim(code)) between 1 and 20);
