# Alcancía Viva — reglas para Claude Code

Proyecto del curso CC451 (IHC, UNI). PWA de educación financiera: React 19 + TypeScript + Vite + Tailwind v4 + Supabase. Idioma de la interfaz y de los commits: español.

## Repositorios y entornos
- `origin` = https://github.com/Faalvial/Alcancia-Viva-Proyecto.git → aquí van TODOS los push. Rama de trabajo: `rediseno-pc04`; `main` se actualiza por PR.
- Repositorio original: https://github.com/ingac98/Alcancia-Viva.git → solo referencia. Nunca push ni PR hacia él.
- Supabase propio: `https://haqdsmtildbcubvtitfk.supabase.co` (URL y clave publicable por defecto en `src/live/client.ts`). La clave del LLM (`GROQ_API_KEY`) vive solo en los secretos de Supabase.
- Sitio publicado: https://alcancia-viva-pc04.netlify.app (despliegue manual: `npm run build` y subir `dist/` con `_redirects` y `_headers`).
- Las migraciones de `supabase/migrations/` ya están aplicadas; una migración nueva debe ser aditiva y probarse en una transacción que se revierte.

## Reglas inviolables
- Commits y PRs SIN atribución a Claude: nunca añadir líneas `Co-Authored-By: Claude…`, `Claude-Session:` ni "🤖 Generated with Claude Code". El autor es el usuario configurado en git; no cambiar `git config user.name/user.email`. Antes de cada push, revisar con `git log --format=%B origin/main..HEAD | grep -iE "claude|anthropic"`.
- NO romper las pruebas: `npm run test:recovery && npm run test:playback && npm run test:voice && npm run test:history && npm run test:garden` y `npm run build` sin errores. Con `npx vite preview --port 4173` en marcha, los scripts `scripts/evidence/check-*.cjs` deben pasar.
- NO eliminar ningún atributo ARIA, `role`, `aria-live`, skip-link, ni bajar ningún target táctil de 44 px (NFR-04, WCAG 2.2 AA).
- Conservar alto contraste (`.av-contrast`), texto 200 % (`.av-large`) y movimiento reducido (`.av-still` + `prefers-reduced-motion`). Toda animación nueva debe desactivarse con ellas.
- Conservar la alternativa escrita de cada función de voz. La voz nunca es la única vía.
- Microcopy sin juicios (NFR-10). Nunca "gastaste demasiado", "mal", "error tuyo".
- Moneda siempre PEN con el helper `soles()`.
- Mantener los IDs de trazabilidad (HU-xx, FR-xx, NFR-xx) en los mensajes de commit y en `docs/trazabilidad-pc04.md`.

## Convenciones
- Tokens de diseño en `src/styles/tokens.css`; nada de colores hexadecimales sueltos en componentes.
- Iconos: `lucide-react`. Componentes en `src/components/`, hooks en `src/hooks/`, lógica pura en `src/live/*.ts` con pruebas en `tests/`.
- Pruebas de interfaz con backend simulado (`scripts/evidence/mock-backend.cjs`); nunca tocar datos reales en pruebas.
- Capturas de evidencia en `docs/evidence/pc04/` (EV-xx) y su índice en ese README.
