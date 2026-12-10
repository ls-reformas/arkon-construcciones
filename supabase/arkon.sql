-- =====================================================================
--  ARKON CONSTRUCCIONES · Base de datos (Supabase)
--  Pega TODO este archivo en Supabase → SQL Editor → New query → Run.
--  Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- Extensión para que la base de datos pueda llamar a Resend (envío de emails)
create extension if not exists pg_net;

-- ---------------------------------------------------------------------
-- 1. Ajustes generales
-- ---------------------------------------------------------------------
create table if not exists public.ajustes (
  clave text primary key,
  valor text not null
);
insert into public.ajustes (clave, valor) values
  ('email_avisos', 'lsreformasinfo@gmail.com'),
  ('url_panel',    'https://ls-reformas.github.io/arkon-construcciones/admin.html')
on conflict (clave) do nothing;

-- ---------------------------------------------------------------------
-- 2. Administradores (quién puede entrar al panel)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email text primary key
);
insert into public.admins (email) values ('lsreformasinfo@gmail.com')
on conflict (email) do nothing;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------------
-- 3. Categorías de servicios (se activan desde el panel)
-- ---------------------------------------------------------------------
create table if not exists public.categorias (
  id          text primary key,
  titulo      text not null,
  descripcion text not null default '',
  imagen      text,                       -- 'img/archivo.jpg' o 'art:dibujo'
  activa      boolean not null default false,
  lanzamiento boolean not null default false,
  orden       int not null default 0,
  actualizado timestamptz not null default now()
);

insert into public.categorias (id, titulo, descripcion, imagen, activa, lanzamiento, orden) values
 ('banos','Baños y cocinas','Reformas y renovaciones de los espacios esenciales del hogar: distribución, revestimientos, mobiliario y equipamiento.','art:kitchen',true,true,1),
 ('pintura','Pintura y decoración','Renovación de paredes, techos, acabados y espacios interiores para cambiar la percepción de toda la vivienda.','img/pintura.jpg',true,true,2),
 ('parciales','Reformas parciales','Renovación de estancias, redistribución de espacios, carpintería y mejoras específicas sin intervenir toda la casa.','img/parciales.jpg',true,true,3),
 ('integrales','Reformas integrales','Proyectos de renovación completa de viviendas y espacios, coordinados por profesionales con capacidad para abordarlos.','img/hero.jpg',true,true,4),
 ('suelos','Suelos y alicatados','Pavimentos, revestimientos cerámicos, tarima y alicatados para interiores y zonas húmedas.','art:floor',false,false,5),
 ('pladur','Pladur y falsos techos','Tabiquería seca, trasdosados, falsos techos e integración de iluminación.','img/pladur.jpg',false,false,6),
 ('instal','Electricidad y fontanería','Renovación de instalaciones eléctricas y de fontanería, puntos de luz, cuadros y tomas de agua.','img/electricidad.jpg',false,false,7),
 ('fachadas','Fachadas y tejados','Rehabilitación de fachadas, cubiertas, impermeabilizaciones y elementos exteriores.','art:facade',false,false,8)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 4. Solicitudes de clientes
-- ---------------------------------------------------------------------
create table if not exists public.solicitudes (
  id          uuid primary key default gen_random_uuid(),
  creado      timestamptz not null default now(),
  nombre      text not null check (char_length(nombre) between 2 and 120),
  telefono    text not null check (char_length(telefono) between 6 and 30),
  email       text not null check (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  ubicacion   text not null check (char_length(ubicacion) between 2 and 120),
  servicio    text not null check (char_length(servicio) between 1 and 80),
  presupuesto text check (char_length(presupuesto) <= 60),
  plazo       text check (char_length(plazo) <= 60),
  descripcion text not null check (char_length(descripcion) between 5 and 4000),
  fotos       text[] not null default '{}' check (cardinality(fotos) <= 8),
  estado      text not null default 'nueva'
              check (estado in ('nueva','en_contacto','derivada','cerrada','descartada')),
  notas       text not null default ''
);
create index if not exists solicitudes_creado_idx on public.solicitudes (creado desc);

-- ---------------------------------------------------------------------
-- 5. Candidaturas de profesionales
-- ---------------------------------------------------------------------
create table if not exists public.profesionales (
  id           uuid primary key default gen_random_uuid(),
  creado       timestamptz not null default now(),
  nombre       text not null check (char_length(nombre) between 2 and 120),
  telefono     text not null check (char_length(telefono) between 6 and 30),
  email        text not null check (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  zona         text not null check (char_length(zona) between 2 and 120),
  especialidad text not null check (char_length(especialidad) between 1 and 80),
  experiencia  text not null default '' check (char_length(experiencia) <= 2000),
  estado       text not null default 'nueva'
               check (estado in ('nueva','en_revision','colaborador','descartado')),
  notas        text not null default ''
);
create index if not exists profesionales_creado_idx on public.profesionales (creado desc);

-- ---------------------------------------------------------------------
-- 6. Seguridad (RLS): el público solo puede leer categorías y enviar
--    formularios; todo lo demás, solo los administradores.
-- ---------------------------------------------------------------------
alter table public.ajustes       enable row level security;
alter table public.admins        enable row level security;
alter table public.categorias    enable row level security;
alter table public.solicitudes   enable row level security;
alter table public.profesionales enable row level security;

drop policy if exists "ajustes admin"            on public.ajustes;
drop policy if exists "admins se ven a si mismos" on public.admins;
drop policy if exists "categorias lectura"       on public.categorias;
drop policy if exists "categorias admin"         on public.categorias;
drop policy if exists "solicitudes enviar"       on public.solicitudes;
drop policy if exists "solicitudes admin leer"   on public.solicitudes;
drop policy if exists "solicitudes admin editar" on public.solicitudes;
drop policy if exists "solicitudes admin borrar" on public.solicitudes;
drop policy if exists "profesionales enviar"       on public.profesionales;
drop policy if exists "profesionales admin leer"   on public.profesionales;
drop policy if exists "profesionales admin editar" on public.profesionales;
drop policy if exists "profesionales admin borrar" on public.profesionales;

create policy "ajustes admin" on public.ajustes
  for select to authenticated using (public.is_admin());
create policy "admins se ven a si mismos" on public.admins
  for select to authenticated using (public.is_admin());

create policy "categorias lectura" on public.categorias
  for select to anon, authenticated using (true);
create policy "categorias admin" on public.categorias
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "solicitudes enviar" on public.solicitudes
  for insert to anon, authenticated with check (estado = 'nueva' and notas = '');
create policy "solicitudes admin leer" on public.solicitudes
  for select to authenticated using (public.is_admin());
create policy "solicitudes admin editar" on public.solicitudes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "solicitudes admin borrar" on public.solicitudes
  for delete to authenticated using (public.is_admin());

create policy "profesionales enviar" on public.profesionales
  for insert to anon, authenticated with check (estado = 'nueva' and notas = '');
create policy "profesionales admin leer" on public.profesionales
  for select to authenticated using (public.is_admin());
create policy "profesionales admin editar" on public.profesionales
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "profesionales admin borrar" on public.profesionales
  for delete to authenticated using (public.is_admin());

-- Permisos de acceso (la seguridad real la ponen las políticas de arriba)
grant select on public.categorias to anon, authenticated;
grant update on public.categorias to authenticated;
grant insert on public.solicitudes, public.profesionales to anon, authenticated;
grant select, update, delete on public.solicitudes, public.profesionales to authenticated;
grant select on public.ajustes, public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 7. Fotos de las solicitudes (almacenamiento privado)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "arkon subir fotos"  on storage.objects;
drop policy if exists "arkon ver fotos"    on storage.objects;
drop policy if exists "arkon borrar fotos" on storage.objects;

create policy "arkon subir fotos" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'solicitudes');
create policy "arkon ver fotos" on storage.objects
  for select to authenticated using (bucket_id = 'fotos' and public.is_admin());
create policy "arkon borrar fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.is_admin());

-- ---------------------------------------------------------------------
-- 8. Aviso por email con cada formulario (vía Resend)
--    La clave de Resend se guarda aparte, en Vault, con el nombre
--    'resend_api_key' (ver paso a paso). Si falta, no se envía nada
--    y el formulario se guarda igualmente.
-- ---------------------------------------------------------------------
create or replace function public.esc_html(t text)
returns text language sql immutable
as $$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
$$;

create or replace function public.fila_email(etiqueta text, valor text)
returns text language sql immutable
as $$
  select '<tr><td style="padding:10px 14px;border-bottom:1px solid #e6e3da;color:#858B95;font-size:13px;width:150px;vertical-align:top">'
      || public.esc_html(etiqueta)
      || '</td><td style="padding:10px 14px;border-bottom:1px solid #e6e3da;color:#101E35;font-size:15px;white-space:pre-wrap">'
      || coalesce(nullif(public.esc_html(valor), ''), '—') || '</td></tr>';
$$;

create or replace function public.avisar_email()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  api_key text;
  destino text;
  panel   text;
  asunto  text;
  titulo  text;
  filas   text;
  html    text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if api_key is null then
    return new;
  end if;
  select valor into destino from public.ajustes where clave = 'email_avisos';
  select valor into panel   from public.ajustes where clave = 'url_panel';

  if tg_table_name = 'solicitudes' then
    asunto := 'Nueva solicitud · ' || new.servicio || ' · ' || new.nombre;
    titulo := 'Nueva solicitud de asesoramiento';
    filas  := public.fila_email('Nombre', new.nombre)
           || public.fila_email('Teléfono', new.telefono)
           || public.fila_email('Email', new.email)
           || public.fila_email('Ubicación', new.ubicacion)
           || public.fila_email('Servicio', new.servicio)
           || public.fila_email('Presupuesto', coalesce(nullif(new.presupuesto, ''), 'No indicado'))
           || public.fila_email('Inicio', new.plazo)
           || public.fila_email('Fotografías', cardinality(new.fotos)::text || ' (ver en el panel)')
           || public.fila_email('Proyecto', new.descripcion);
  else
    asunto := 'Nueva candidatura de profesional · ' || new.especialidad || ' · ' || new.nombre;
    titulo := 'Nueva candidatura para la red ARKON';
    filas  := public.fila_email('Nombre / empresa', new.nombre)
           || public.fila_email('Teléfono', new.telefono)
           || public.fila_email('Email', new.email)
           || public.fila_email('Zona', new.zona)
           || public.fila_email('Especialidad', new.especialidad)
           || public.fila_email('Experiencia', new.experiencia);
  end if;

  html := '<div style="background:#F4F3EF;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">'
       || '<table role="presentation" cellspacing="0" cellpadding="0" style="max-width:620px;width:100%;margin:0 auto;background:#ffffff;border-top:3px solid #C4A46A">'
       || '<tr><td style="background:#101E35;padding:22px 24px;color:#ffffff;font-size:20px;letter-spacing:4px">ARKON <span style="color:#C4A46A;font-size:11px;letter-spacing:3px">CONSTRUCCIONES</span></td></tr>'
       || '<tr><td style="padding:24px 24px 8px;color:#101E35;font-size:20px">' || public.esc_html(titulo) || '</td></tr>'
       || '<tr><td style="padding:8px 10px 16px"><table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse">' || filas || '</table></td></tr>'
       || '<tr><td style="padding:4px 24px 28px"><a href="' || public.esc_html(panel) || '" style="display:inline-block;background:#C4A46A;color:#101E35;text-decoration:none;padding:12px 20px;font-size:13px;font-weight:bold;letter-spacing:1px">ABRIR EL PANEL</a>'
       || '<p style="color:#858B95;font-size:12px;margin:18px 0 0">Responde a este email para escribir directamente a ' || public.esc_html(new.email) || '.</p></td></tr>'
       || '</table></div>';

  perform net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || api_key, 'Content-Type', 'application/json'),
    body    := jsonb_build_object(
                 'from', 'ARKON Web <onboarding@resend.dev>',
                 'to', jsonb_build_array(destino),
                 'reply_to', new.email,
                 'subject', asunto,
                 'html', html)
  );
  return new;
exception when others then
  -- Un fallo del email nunca debe impedir que se guarde el formulario
  raise warning 'ARKON: no se pudo enviar el aviso por email: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists avisar_solicitud on public.solicitudes;
create trigger avisar_solicitud after insert on public.solicitudes
  for each row execute function public.avisar_email();

drop trigger if exists avisar_profesional on public.profesionales;
create trigger avisar_profesional after insert on public.profesionales
  for each row execute function public.avisar_email();

-- Las funciones internas no se pueden llamar desde la web
revoke execute on function public.avisar_email() from public, anon, authenticated;
