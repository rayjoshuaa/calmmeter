# Project UAES Compliance Record

**Application:** CalmMeter — the friendly classroom noise meter
**Repository:** https://github.com/rayjoshuaa/calmmeter
**Owner:** Ray Joshua (Project Owner)
**UAES version adopted:** UAES-001 v1.0 (with UAES-UI-001 v1.0)
**Compliance level:** 1
**Status:** Approved — UAES adopted for all applications by the Project Owner, 2026-11-01

## Applicable standards

- [x] UAES-001
- [x] UAES-UI-001
- [x] UAES-DEP-001 — Cloudflare Pages Git integration: every push to `main` deploys automatically
- [x] UAES-SEC-001 — baseline: no accounts, no data collection, no secrets; microphone audio is analysed live in the browser and is never recorded, stored, or transmitted; the one storage read is guarded
- [x] UAES-TST-001 — Level 1: type-check + production build verification plus manual testing of success, invalid-input, and failure flows
- [x] UAES-AI-001 — verification discipline: no change is claimed verified without a check
- [ ] UAES-DB-001 — not applicable: no database. The only value kept between visits is the teacher's sensitivity setting in the browser's localStorage (key `calmmeter_sensitivity`)

## Project-specific stack

- Frontend: React 19 + Vite + TypeScript, Tailwind CSS v4, shadcn/ui (radix-nova, neutral) — the UAES-UI-001 recommended foundation, adopted for the whole Teacher Tools family. The project was copied from the ClassTimer+ shadcn project (v2.1.6, the family's one-screen template) at v1.0.0.
- Backend: None
- Database: None (browser localStorage only, one setting)
- Hosting/deployment: Cloudflare Pages, Git-connected to this repository (production branch `main`), build command `npm run build`, output `dist`, `NODE_VERSION=22`. The live URL is recorded here once the Pages project is connected.
- Testing: `npm run build` (tsc type-check + Vite production build); manual flow tests (start/stop listening, microphone-denied message, sensitivity remembered across a reload, Calm Challenge win / sustained-breach restart / stop flows, challenge line and progress, fullscreen, keyboard Space and F); accessibility review against WCAG 2.2 AA (contrast, focus visibility, touch targets, screen-reader announcements on state changes only)

## Exceptions

| Standard/rule | Reason | Impact | Alternative/control | Approval |
|---|---|---|---|---|
| UAES-001 §5, §20 — project guidance file location | Project guidance is kept with the project documentation in `docs/` rather than at the repository root | Keeps the repository root focused on the app itself | The same guidance content is maintained in the project documentation; the standards repository itself is never modified | Project Owner, 2026-11-01 |

## Authoritative project documents

- Requirements: `README.md` (this repository)
- Architecture: This record — static React application, no backend
- Decisions: The Exceptions table above
- Security: This record — no personal data is collected, stored, or transmitted; microphone sound is measured live on the device only and is never recorded; the build makes no network requests at runtime (the Geist font is self-hosted by the build)
- Deployment: Cloudflare Pages, Git-connected — pushes to `main` deploy automatically once the Pages project is connected with the build settings above; the Deployments tab in Cloudflare is the release record, and rollback is available there per deployment
