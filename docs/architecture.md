# Architecture

## Overview

ProyectoMental V2 is a single Nuxt 4 application deployed as a Node server in Docker. The web app uses server-side rendering for public pages and can later be wrapped by Capacitor for iOS and Android.

```text
Browser / Capacitor WebView
        │
        ▼
Nuxt 4 + Vue 3 + Nuxt UI
        │
        ├── Public pages and editorial content (Nuxt Content)
        ├── Chart UI and BodyGraph (SVG)
        ├── Domain services (calculation, validation, export)
        │
        ▼
Nitro server routes
        │
        ├── Supabase Auth + PostgreSQL (EU)
        ├── SMTP provider
        ├── GlitchTip
        └── Umami
```

## Application boundaries

- `app/` — pages, components, layouts, composables, design tokens.
- `server/` — API routes, server-only integrations, validation, rate limits.
- `shared/` or domain modules — pure calculation and chart types, testable without Nuxt.
- `content/` — reviewed Markdown guides.
- `docs/` — product, architecture, security, and operations.

The calculation engine must sit behind an internal interface. The rest of the app should not import the third-party engine directly.

## Stack

| Concern       | Decision                                               |
| ------------- | ------------------------------------------------------ |
| Runtime       | Node.js 24                                             |
| Framework     | Nuxt 4 / Vue 3                                         |
| Language      | TypeScript strict                                      |
| Styling       | Tailwind CSS 4 + Nuxt UI v4                            |
| State         | Pinia                                                  |
| Content       | Nuxt Content v3, native SQLite connector               |
| i18n          | `@nuxtjs/i18n`, Spanish only initially                 |
| Database/auth | Supabase EU, separate dev and production projects      |
| Calculation   | Isolated MIT engine, validated against Jovian Archive  |
| Hosting       | Coolify on existing VPS, Dockerfile + healthcheck      |
| Backups       | Supabase + encrypted logical dumps in Cloudflare R2 EU |
| Email         | Own SMTP                                               |
| Analytics     | Umami self-hosted, cookieless                          |
| Errors        | GlitchTip self-hosted                                  |
| CI            | GitHub Actions                                         |

## Environments

| Environment       | Domain                   | Branch           | Purpose               |
| ----------------- | ------------------------ | ---------------- | --------------------- |
| Local             | `localhost:3000`         | feature branches | Development and tests |
| Staging / preview | `dev.proyectomental.com` | Pull Requests    | Review before merge   |
| Production        | `proyectomental.com`     | `main`           | Public users          |

The production deployment must not happen until CI passes and the user approves the merge. Coolify is connected through its GitHub App and MCP.

## Data model (initial)

- `profiles` — optional account profile, linked to Supabase Auth.
- `charts` — owner, name, birth data, calculation result snapshot, timestamps.
- `chart_exports` — optional metadata for generated files; no permanent export storage by default.
- `content` — versioned in Git, not the application database.

Birth data is personal data. Do not store it in analytics, error payloads, logs, or URLs.

## Security boundaries

- Browser receives only the public Supabase anon key.
- Service-role key stays server-side and must never be exposed in a public runtime config.
- All chart writes are validated server-side and scoped to the authenticated user.
- RLS is enabled on all user tables and denies by default.
- Exports are generated server-side or in a controlled client flow without leaking other users' data.
- The Coolify MCP token is scoped to the team and used only for infrastructure operations.

## Current implementation

- Nuxt application, Dockerfile, healthcheck and CI are in place.
- The local MVP implements the form, city lookup, chart engine wrapper, BodyGraph, local library and PNG/PDF export.
- The calculation engine is isolated in `server/utils/chart-engine.ts`.
- Supabase migrations and RLS policies are prepared in `supabase/`, but not applied.
- Accounts remain behind `NUXT_PUBLIC_ACCOUNTS_ENABLED=false`.

## Pending technical work

- Validate the calculation against a legal Jovian reference set.
- Repair the staging Supabase instance and create the minimal production instance.
- Apply migrations and test RLS with two users.
- Connect optional accounts and synchronization behind the feature flag.
- Add Umami and GlitchTip services.
- Add Cloudflare R2 backup workflow and restore drill.
- Add Capacitor shell after web MVP.

## Compatibilidad del cálculo y la interfaz

El adaptador usa `free-human-design` 2.0.0 (MIT) porque el registro dejó de servir 1.0.1. Lee `bodygraph` en la respuesta del motor y conserva el formato de las cartas locales. La comparación completa con Jovian sigue pendiente.

El gráfico SVG representa los nueve centros, 36 canales y 64 puertas con posiciones estables. La selección de un centro es local a la vista.

## Cielos estrellados

La portada muestra un paisaje de montaña visto desde tierra. Solo varía el brillo de estrellas detectadas en el cielo, por encima de las cumbres. La vista es ilustrativa e independiente del lugar y la fecha de nacimiento.

La aplicación detecta los máximos locales de la imagen del cielo. En un lienzo superpuesto interpola entre dos exposiciones de cada estrella en una zona de 5 × 5 píxeles de la imagen original. El tamaño se mantiene fijo. La fase y amplitud cambian de manera continua, con una cadencia acotada. Al ocultarse el cielo o la pestaña se suspende el dibujo. La preferencia de movimiento reducido deja la fotografía estática.

El cristal del título y el botón se genera en el navegador. La distancia al contorno de las letras y la curva de las esquinas del botón determinan el relieve de cada acabado. La refracción toma muestras del cielo local y la reflexión usa una vista más amplia de la misma fotografía. Un trabajador web recibe únicamente las imágenes, la máscara del título y los parámetros gráficos. No accede a los campos del formulario. El título se dibuja una vez después de cargar Spectral. El navegador escala el mismo reflejo al cambiar de tamaño. El botón actualiza el reflejo al cambiar la geometría. La respuesta inicial incluye imágenes WebP del cristal para móvil y escritorio. Las imágenes se obtienen exportando los lienzos de la portada y se muestran hasta que el navegador termina de calcular el reflejo. Si el cálculo no está disponible, se conserva la imagen inicial. Los modos de alto contraste conservan el texto y el botón con estilos CSS.

Las estrellas fugaces se dibujan en un lienzo estrecho orientado según la trayectoria. Cada punto del recorrido conserva su instante de paso para calcular el brillo, el enfriamiento y la difusión de la estela. Solo se solicitan fotogramas durante el paso. Al salir del cielo, ocultar la pestaña o activar el movimiento reducido se cancela la animación y el temporizador.

## Búsqueda de localidades

El servidor consulta un catálogo local de 238.152 localidades adaptado de GeoNames. La búsqueda admite nombres sin tildes y términos como provincia o país. El catálogo incluye coordenadas y zonas horarias IANA. El navegador recibe hasta ocho coincidencias por consulta. Las fuentes y el proceso de actualización están en [GEONAMES.md](../server/assets/GEONAMES.md).
