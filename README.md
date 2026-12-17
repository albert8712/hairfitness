# Barbería Norte — Landing + Reservas (mobile-first)

Web app mobile-first para una barbería local. Incluye landing pública (servicios, galería, ubicación) y sistema de reservas con autenticación por teléfono + PIN, reutilizando el patrón ya definido en el proyecto con InsForge.

> **Estado:** MVP funcional (landing + auth + reservas + admin). El contenido (servicios/galería/ubicación) es estático y se edita en código.

## Stack

- **Frontend:** React 19 + Vite 8 + TypeScript (SPA) + `react-router-dom`.
- **Estilos:** CSS nativo (mobile-first, sin framework UI pesado).
- **Backend:** [InsForge](https://insforge.dev) (`@insforge/sdk`) usado **solo** para:
  - Auth (teléfono + PIN)
  - Reservas (slots + bookings)
  - Lectura de perfil/rol para admin
- **Contenido estático (sin backend):** servicios, galería y ubicación en `src/content/` e imágenes en `public/`.
- **CLI:** `@insforge/cli` para migraciones/config.

## Lo que incluye

### Landing (pública)
- **Hero:** nombre, eslogan, CTA “Reservar turno” (va a reservar si hay sesión, o a login si no), saludo si hay sesión.
- **Servicios:** tarjetas desde `src/content/services.ts` (nombre, descripción, precio, duración, imagen). Botón “Ver en galería” filtra/scroll a la galería.
- **Galería:** grid responsivo desde `src/content/gallery.ts` + imágenes en `public/gallery/` (thumbnail + full), `loading="lazy"`, dimensiones explícitas, modal con navegación y cierre por **swipe down** / botón / Escape. Respeta `prefers-reduced-motion`.
- **Ubicación y contacto:** dirección, horarios, teléfono/email, WhatsApp, redes, mapa embebido, CTA de reserva. Datos en `src/content/location.ts`.
- **Footer.**

### Cliente (autenticado)
- Registro / login por **teléfono + PIN de 4 dígitos** (sin confirmación, reutiliza `AuthContext`, `phone.ts`, `deviceAccounts.ts`).
- **Selector de cuentas guardadas en el dispositivo** (solo nombre/teléfono; nunca PIN/tokens).
- **Reservar turno:** servicio → fecha → slot disponible → confirmación. Crea la reserva de forma atómica (RPC `create_booking`).
- **Mis reservas:** historial con estado (confirmada / cancelada / completada), actualización al volver a la pestaña.

### Administrador (`/admin`, protegido por `role = 'admin'`)
- Vista por fecha: reservas del día + contadores (confirmadas/disponibles/ocupados).
- **Cancelar reserva:** llama RPC `cancel_booking` (marca cancelada, libera el slot). El cliente lo ve en “Mis reservas”.
- **Aviso al cliente al cancelar (sin email):** botones que abren la app de **SMS** o **WhatsApp** con el número del cliente y un mensaje profesional de cancelación prellenado.
- **Generar disponibilidad:** crea slots por fecha (inicio/fin/intervalo en minutos).

## Estructura del proyecto

```text
migrations/
  20261209144329_create-profiles.sql
  20261209161743_add-profile-role-contact.sql
  20261209161812_create-availability-slots.sql
  20261209161830_create-bookings.sql
public/
  brand/ services/ gallery/ icon.svg manifest.webmanifest
src/
  admin/                # AdminPage
  auth/                 # AuthContext (sesión + role)
  components/
    layout/             # Header
    ui (Button, PhoneField, PinField, Avatar, Logo)
  content/              # ESTÁTICO EDITABLE: services.ts, gallery.ts, location.ts
  lib/                  # insforge, phone, deviceAccounts, authErrors, bookings, dates
  screens/              # LandingScreen, AuthFlowScreen, BookScreen, MyBookingsScreen
  sections/             # Hero, Services, Gallery, Location, Footer
  styles/               # tokens.css, base.css, app.css, screens.css, index.css
  App.tsx               # rutas + guards
  main.tsx
```

## Contenido estático (editar aquí)

- `src/content/services.ts` — servicios (`id`, nombre, descripción, precio, duración, imagen, `galleryTag`).
- `src/content/gallery.ts` — fotos (`src`, `thumbSrc`, `alt`, `caption`, `tags`, dimensiones).
- `src/content/location.ts` — nombre, dirección, horarios, teléfono/WhatsApp/email, mapa, redes.
- Imágenes: `public/services/` y `public/gallery/` (actualmente SVGs placeholder marcados **EDITAR**; reemplazar por fotos reales `.webp/.jpg`).

## Modelo de datos (InsForge)

Migraciones aplicadas:

| Migración | Qué hace |
|---|---|
| `20261209144329_create-profiles.sql` | `profiles` + RLS base |
| `20261209161743_add-profile-role-contact.sql` | `role` (`client/admin`), `contact_email`, función `is_admin()` (SECURITY DEFINER), policy admin-read |
| `20261209161812_create-availability-slots.sql` | `availability_slots` (fecha/hora/bloque, `is_booked`, unique date+start) + RLS |
| `20261209161830_create-bookings.sql` | `bookings` (cliente/servicio/slot/estado) + RLS + RPC `create_booking` y `cancel_booking` |

Notas:
- `bookings.service_id` es un string que referencia el catálogo estático (`src/content/services.ts`), **no** una FK.
- Doble reserva evitada por `unique(slot_id)` + lock/chequeo atómico en `create_booking`.
- `role` admin se asigna manualmente (SQL/CLI), nunca desde la UI.

## Configuración local

```bash
cp .env.example .env.local
npm install
npm run dev
```

Variables (`.env.local`):
```env
VITE_INSFORGE_BASE_URL=https://k85m2f4b.us-east.insforge.app
VITE_INSFORGE_ANON_KEY=<anon_key>
VITE_DEFAULT_COUNTRY_CODE=53
```

> La anon key es pública (cliente). La admin key vive en `.insforge/project.json` y **nunca** debe ir al frontend ni commitearse.

## Comandos útiles

```bash
npm run dev
npm run typecheck
npm run build

npx -y @insforge/cli current
npx -y @insforge/cli metadata --json
npx -y @insforge/cli db migrations up --all
npx -y @insforge/cli db query "select id, phone, full_name, role from public.profiles" --json
```

## Promover un admin (manual)

```bash
npx -y @insforge/cli db query "UPDATE public.profiles SET role='admin' WHERE phone='+525512345678';" --json
```

## Seeds de prueba

- Slots: generados para 15 días (Lun–Vie 10:00–19:20, Sáb 10:00–15:20, intervalos 40 min).
- Usuario demo: `+525500000001` / PIN `1234` (Cliente Demo) con 1 reserva de ejemplo. (Si existía el demo anterior con PIN de 6 dígitos, actualizar su PIN o volver a sembrarlo.)

## Decisiones de diseño / producto

- **Mobile-native:** hover solo en `(hover: hover) and (pointer: fine)`, feedback en `:active/pressable`, `100dvh`, inputs `font-size: 16px`, `-webkit-tap-highlight-color` transparente en controles, `touch-action: manipulation`, safe-areas en padding, sin `user-select` en body (solo botones).
- **Motion (apple-design):** transiciones cortas ease-out, feedback inmediato, modal con animación suave y respeta `prefers-reduced-motion`; sin rebotes exagerados.
- **Auth (decisión actualizada):** teléfono + PIN de **4 dígitos** (sin confirmación). El país por defecto es **Cuba (+53)**. La política de contraseña de InsForge se alinea a `min_length = 4` (`insforge.toml`) para que el PIN funcione.
- **Header mobile:** la marca puede truncar/compactarse en pantallas estrechas y la CTA “Reservar” del header se oculta en <420px para evitar solapamiento con “Entrar” (la reserva sigue disponible en hero/menú).
- **Cancelación (decisión confirmada):** no se envía email. El admin cancela en panel y avisa al cliente con botones **SMS / WhatsApp** (mensaje profesional prellenado). El estado cancelado queda visible para el cliente en “Mis reservas” (verificable).
- **Sin realtime v1:** se refresca al cargar/enfocar/cancelar/reservar.
- **Rol admin manual** por SQL/CLI.

## Verificación realizada

- `npm run typecheck` ✅
- `npm run build` ✅
- Migraciones aplicadas en InsForge ✅
- Seed de slots + usuario/reserva demo creado ✅

**Pendiente de verificación en dispositivo real (no comprobable desde este entorno):** hover pegajoso en táctil, safe-areas con notch, teclado iOS sin zoom, swipe-to-close del modal de galería, apertura de enlaces `sms:`/`wa.me` en Android/iOS.

## Despliegue en Cloudflare (demo)

**Decisión (2026-12-16):** Git integration con el repo `albert8712/hairfitness`, rama `main`.

> **Nota importante:** el proyecto conectado en Cloudflare es un **Worker con static assets** (el flujo actual de “Workers & Pages → Connect to Git”), no un proyecto Pages clásico. Por eso el dominio gratis será `https://hairfitness.<subdominio>.workers.dev` (se puede renombrar el Worker a `barberia-norte` en el dashboard para obtener `barberia-norte.<subdominio>.workers.dev`). Para tener `*.pages.dev` hay que crear un proyecto **Pages** aparte y volver a usar `_redirects`.

### Archivos de despliegue incluidos

- `wrangler.jsonc` + `@cloudflare/vite-plugin` — config del Worker con `assets.not_found_handling = "single-page-application"` (fallback SPA para `BrowserRouter`, sin `_redirects`).
- `public/_headers` — cache inmutable para `/assets/*`, `no-cache` para `index.html`, cabeceras básicas de seguridad (soportado por Workers static assets).
- `public/robots.txt` — permite crawlers para previews sociales (ver sección de metadata); el `noindex` se mantiene con `meta robots` en `index.html`.
- `.nvmrc` — Node 22 (en Cloudflare: fijar también `NODE_VERSION=22`).
- `index.html` / `public/manifest.webmanifest` — branding “Barbería Norte”, `theme-color #0b0b0b`, `meta robots noindex`.

> **No usar `public/_redirects` con `/* /index.html 200` en Workers static assets:** Cloudflare lo rechaza con `Infinite loop detected in this rule` (code 100324) porque `/index.html` se normaliza a `/` y vuelve a disparar la regla. El fallback SPA ya lo hace `not_found_handling`.

### Configuración en Cloudflare Dashboard

1. Workers & Pages → Create → Connect to Git → `albert8712/hairfitness` (rama `main`).
2. Build command: `npm run build`
3. Deploy command: `npx wrangler deploy`
4. Build output / assets directory: `dist`
5. Variables de entorno (Production y Preview):
   - `VITE_INSFORGE_BASE_URL=https://k85m2f4b.us-east.insforge.app`
   - `VITE_INSFORGE_ANON_KEY=<anon_key pública>`
   - `VITE_DEFAULT_COUNTRY_CODE=53`
   - `NODE_VERSION=22`
6. Deploy. URL actual: `https://hairfitness.albert8712.workers.dev/` (renombrando el Worker a `barberia-norte`: `https://barberia-norte.<subdominio>.workers.dev`).

> Cloudflare construye en su CI y **no** lee `.env.local`. Si faltan las variables `VITE_*`, la app compila pero falla al autenticarse/reservar.

### Metadata para redes sociales

- Open Graph + Twitter Card en `index.html` con URLs absolutas a `https://hairfitness.albert8712.workers.dev/`.
- Imagen OG: `public/og/barberia-norte-og.jpg` (1200×630, JPG, ~88 KB).
- `public/robots.txt` permite crawlers (incluidos WhatsApp/Facebook/X/LinkedIn/Telegram/Slack/Discord) para que generen previews. El `meta robots noindex,nofollow` de `index.html` mantiene la demo fuera de buscadores.
- Si cambia el dominio, actualizar `canonical`, `og:url`, `og:image` y `twitter:image` en `index.html`.
- Para invalidar caché de previews: cambiar el nombre del archivo de imagen (ej. `barberia-norte-og-v2.jpg`) y usar el Sharing Debugger de Facebook/WhatsApp.
- `public/icon.svg` actualizado al monograma “N” cobre/negro de la marca.

### Verificación post-deploy

- [ ] `/`, `/entrar`, `/reservar`, `/mis-reservas`, `/admin` cargan sin 404 (fallback SPA).
- [ ] Registro con PIN de 4 dígitos + login + logout + selector de cuentas.
- [ ] Reserva completa y aparece en “Mis reservas”.
- [ ] Admin: ver por fecha, cancelar, botones SMS/WhatsApp con mensaje prellenado.
- [ ] Sin errores CORS/401 en consola; requests a InsForge 200.
- [ ] Prueba en iOS Safari y Android Chrome (safe-areas, teclado, 100dvh).

### Notas para la demo

- Regenerar disponibilidad (30 días) desde `/admin` antes de mostrar.
- El usuario demo anterior `+525500000001` tenía PIN `123456`; la UI ahora usa PIN de 4 dígitos. Crear/actualizar una cuenta demo con PIN `1234` antes de la demo.
- Mantener `noindex` mientras la demo tenga placeholders; al publicar el sitio real, quitar el `meta robots` de `index.html` (y valorar `robots.txt` más permisivo).

## Plan de tareas

Leyenda: `[x]` hecho · `[ ]` pendiente · `[~]` en progreso.

### Fase 0 — Base (completada)
- [x] Proyecto InsForge vinculado + skills + `.gitignore`/`.env` seguro.
- [x] Auth por teléfono + PIN + selector de cuentas del dispositivo.
- [x] Perfiles + RLS base.

### Fase 1 — Landing estática (completada)
- [x] Estructura de carpetas (`content/sections/screens/admin/lib/styles`).
- [x] Contenido estático tipado (`services.ts`, `gallery.ts`, `location.ts`) con placeholders EDITAR.
- [x] Imágenes placeholder en `public/services` y `public/gallery` (thumb + full).
- [x] Hero con CTA a reserva/login + saludo de sesión.
- [x] Servicios (cards) + “Ver en galería” (filtro/scroll).
- [x] Galería con thumbnails/lazy/dimensiones + modal (swipe/cerrar/teclado) + `prefers-reduced-motion`.
- [x] Ubicación/contacto/horarios/mapa/WhatsApp/CTA.
- [x] Estilos mobile-native + apple-design (tokens, 100dvh, press feedback, reduced-motion).

### Fase 2 — Backend de reservas (completada)
- [x] Migración `profiles.role` + `contact_email` + helper `is_admin()`.
- [x] Migración `availability_slots` + RLS.
- [x] Migración `bookings` + RLS + RPC `create_booking` / `cancel_booking`.
- [x] Seed de slots y reserva de ejemplo.

### Fase 3 — Flujo cliente (completada)
- [x] Router (`react-router-dom`) + guards auth/admin.
- [x] Auth flow adaptado al nuevo diseño (reutiliza lógica existente).
- [x] Reserva: servicio → fecha → slot → confirmación (atómica).
- [x] Mis reservas (estado, motivo cancelación, refresh on focus).

### Fase 4 — Admin (completada)
- [x] Vista por fecha (reservas + contadores slots).
- [x] Cancelar reserva (RPC) + refresco.
- [x] Botones SMS / WhatsApp al cliente con mensaje profesional de cancelación prellenado.
- [x] Generar disponibilidad por fecha (inicio/fin/intervalo).

### Fase 5 — Despliegue / siguientes mejoras
- [x] Despliegue Cloudflare Workers static assets en `https://hairfitness.albert8712.workers.dev/`.
- [x] Metadata para redes sociales (Open Graph/Twitter Card, imagen OG 1200×630, robots para previews).
- [ ] Reemplazar placeholders de `src/content/*` y fotos en `public/` por datos reales.
- [ ] Regenerar slots 30 días y crear cuenta demo con PIN `1234` antes de enseñar.
- [ ] Prueba en dispositivo real (iOS/Android): safe-areas, teclado, sms/wa links, swipe galería.
- [ ] Quitar `meta robots noindex` cuando sea el sitio definitivo.
- [ ] Evitar doble reserva también en UI con refresco optimista/estado en tiempo real (opcional realtime).
- [ ] Bloquear slots pasados con mayor precisión por zona horaria (hoy se filtra por fecha en UI).
- [ ] Panel admin: editar/cerrar días, ver rango semanal, marcar completada.
- [ ] Confirmación por WhatsApp/SMS automática al reservar (requiere proveedor).
- [ ] Tests (unit + e2e flujo reserva/cancelación).

## Notas de seguridad

- No hardcodear llaves. `.env.local` y `.insforge/project.json` están ignorados por git.
- RLS activo en `profiles`, `availability_slots`, `bookings`; mutaciones críticas vía RPC security definer.
- PIN no se guarda en dispositivo; solo se guarda la lista de cuentas (nombre/teléfono) localmente.
- Rol admin solo por SQL/CLI.
