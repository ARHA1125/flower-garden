# CLAUDE.md

Guidance for AI coding agents working in `flower-garden` (frontend) alongside `../serve` (NestJS + PostgreSQL backend).

## Commands
```powershell
npm run dev       # Start Next.js 16 dev server with Turbopack on http://localhost:8441
npm run lint      # ESLint check
npm run typecheck # TypeScript check (tsc --noEmit)
npm run build     # Production Next.js build
npm run check     # Full lint + typecheck + build
```

## Architecture
- **API Client (`src/lib/api.ts`):** All backend requests go through `apiFetch` / `apiUrl` targeting `NEXT_PUBLIC_API_URL` (`http://localhost:8442` by default) with `credentials: "include"` (`fg_session` HttpOnly cookie).
- **Subdomain Proxy (`src/proxy.ts`):** Next.js 16 proxy rewriting `<slug>.flowergarden.fazemii01.dev` to `/<slug>` while skipping `/_next/*`, `/api/*`, static assets, and reserved subdomains.
- **Template Registry (`src/templates/registry.ts`):** Authoritative registry for the 3 active templates (`royal-heirloom`, `sumi-vows`, `polaroid-doodle`) and their theme presets.
- **Public Invitation (`src/app/[slug]/page.tsx`):** Server-rendered public page fetching `/api/public/invitations/:slug`, generating dynamic OG images (`src/app/api/og/route.tsx`), enforcing `DeviceLockGate` (`invite_required`, `needs_claim`, `locked`), mounting `InvitationOpenTracker`, and passing `DynamicInvitationOverride` to the active template.
- **Dashboards (`src/app/dashboard/page.tsx`, `src/app/dashboard/checkin/page.tsx`, `src/app/partner/page.tsx`, `src/app/admin/page.tsx`):** Role-gated management consoles for clients, WO check-in operators, partner agencies, and admins.

## UI & Styling Rules
- Tailwind CSS v4 is configured via `@tailwindcss/postcss` in `src/app/globals.css` (do not create `tailwind.config.js`).
- Use custom-styled UI controls (e.g., `CustomSelect`, `SumiDropdown`, `KoreanGuestStepper`) rather than raw OS `<select>` or native browser dialogs.
- Use Lucide icons (`lucide-react`) or custom SVGs; avoid emojis in UI and code.
