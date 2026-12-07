# Flower Garden Frontend (`flower-garden`)

Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Three.js/WebGL digital wedding invitation SaaS platform.

## Tech Stack
- **Framework:** Next.js 16.2 (`src/proxy.ts` subdomain routing, App Router SSR + Dynamic OG)
- **UI & Motion:** React 19, Tailwind CSS v4, Lucide Icons, Framer Motion, GSAP, Lenis
- **3D & Shaders:** Three.js (`@react-three/fiber`, `@react-three/drei`) with synchronized preset palettes
- **Utilities:** `xlsx` (Excel guest & RSVP exports), `qrcode` & `jsqr` (digital guest QR passes & WO scanner)

## Key Routes
- `/` — Public storefront, pricing tiers, template showcase, and self-service checkout entry
- `/[slug]` — Public wedding invitation with dynamic OpenGraph (`/api/og`), first-device lock gate (`DeviceLockGate`), QR pass modal, open tracking (`InvitationOpenTracker`), Add-to-Calendar, Live Stream embed, RSVP, and Guestbook
- `/templates/*` — Standalone 3D/interactive previews for `royal-heirloom`, `sumi-vows`, and `polaroid-doodle`
- `/dashboard` — Client Area (content CMS, template & preset switcher, guest list & WhatsApp share, engagement funnel & 14-day analytics, billing/Midtrans checkout, White-Label toggle)
- `/dashboard/checkin` — Mobile reception QR check-in scanner (WO Mode)
- `/partner` — WO & Reseller Agency Portal (`partner` role with credit balance)
- `/admin` — Admin Console (users, partners & credits, invitations, billing orders)

## Subdomain Routing
`src/proxy.ts` rewrites `<slug>.flowergarden.fazemii01.dev` (configurable via `NEXT_PUBLIC_ROOT_DOMAIN`) to `/<slug>` while preserving query parameters (`?to=...&theme=...`).

## Environment Variables
Create `.env.local` in `flower-garden/`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8442
NEXT_PUBLIC_SITE_URL=http://localhost:8441
NEXT_PUBLIC_ROOT_DOMAIN=flowergarden.fazemii01.dev
```

## Scripts
```powershell
npm install
npm run dev
npm run check
```
