alter table public.funciones add column if not exists link_entradas text;
alter table public.funciones add column if not exists opcion_vence date;
alter table public.funciones add column if not exists hora_salida time;
alter table public.funciones add column if not exists hora_llegada time;
alter table public.funciones add column if not exists contactos jsonb;
alter table public.finanzas add column if not exists gastos_detalle jsonb;
create table if not exists public.ventas (
  funcion_id uuid not null references public.funciones(id) on delete cascade,
  fecha date not null,
  vendidas integer not null check (vendidas >= 0),
  primary key (funcion_id, fecha)
);
create table if not exists public.gastos_gira (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  rubro text not null,
  concepto text,
  monto numeric(14,2) not null check (monto >= 0),
  creado_en timestamptz not null default now()
);
create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  funcion_id uuid not null references public.funciones(id) on delete cascade,
  autor text not null,
  texto text not null check (char_length(texto) between 1 and 2000),
  creado_en timestamptz not null default now()
);
create index if not exists comentarios_funcion_idx on public.comentarios (funcion_id);
create table if not exists public.contactos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  rol text,
  provincia text,
  ciudad text,
  telefono text,
  email text,
  notas text,
  creado_en timestamptz not null default now()
);
alter table public.ventas enable row level security;
alter table public.gastos_gira enable row level security;
alter table public.comentarios enable row level security;
alter table public.contactos enable row level security;
revoke all on public.ventas, public.gastos_gira, public.comentarios, public.contactos from anon;
grant select, insert, update, delete on public.ventas, public.gastos_gira, public.contactos to authenticated;
grant select, insert, delete on public.comentarios to authenticated;
drop policy if exists "leer ventas" on public.ventas;
drop policy if exists "admin ventas" on public.ventas;
create policy "leer ventas" on public.ventas for select to authenticated using (true);
create policy "admin ventas" on public.ventas for all to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "gastos gira solo admin" on public.gastos_gira;
create policy "gastos gira solo admin" on public.gastos_gira for all to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "leer comentarios" on public.comentarios;
drop policy if exists "escribir comentario propio" on public.comentarios;
drop policy if exists "borrar comentario propio" on public.comentarios;
create policy "leer comentarios" on public.comentarios for select to authenticated using (true);
create policy "escribir comentario propio" on public.comentarios for insert to authenticated
  with check (lower(autor) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "borrar comentario propio" on public.comentarios for delete to authenticated
  using (lower(autor) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.es_admin());
drop policy if exists "leer contactos" on public.contactos;
drop policy if exists "admin contactos" on public.contactos;
create policy "leer contactos" on public.contactos for select to authenticated using (true);
create policy "admin contactos" on public.contactos for all to authenticated using (public.es_admin()) with check (public.es_admin());
create or replace function public.gira_publica()
returns table (fecha date, hora time, ciudad text, provincia text, lugar text, link_entradas text)
language sql
stable
security definer
set search_path = public
as $$
  select f.fecha, f.hora, f.ciudad, coalesce(t.provincia, f.provincia), t.nombre, f.link_entradas
  from public.funciones f
  left join public.teatros t on t.id = f.teatro_id
  where f.estado = 'confirmada'
    and f.tipo = 'teatro'
    and f.fecha >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
  order by f.fecha, f.hora;
$$;
revoke all on function public.gira_publica() from public;
grant execute on function public.gira_publica() to anon, authenticated;
do $$
declare
  tabla text;
begin
  foreach tabla in array array['ventas', 'gastos_gira', 'comentarios', 'contactos'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and tablename = tabla) then
      execute format('alter publication supabase_realtime add table public.%I', tabla);
    end if;
  end loop;
end $$;
