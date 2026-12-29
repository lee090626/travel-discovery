<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Agent skills

### Issue tracker

Issues live in GitHub Issues via the `gh` CLI (the GitHub repo is not created yet; add the `origin` remote first). See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `docs/glossary.md` (root `*.md` is gitignored, except `AGENTS.md` and `CLAUDE.md`) and `docs/adr/`. See `docs/agents/domain.md`.

## GitHub authority

Mode: autonomous

Allowed actions:
- Read and list issues
- Read and list pull requests
- Create issues
- Update issues
- Close issues
- Create branches
- Create commits
- Push branches
- Create pull requests
- Update pull requests
- Merge pull requests
- Delete branches
- Deploy

Blocked actions:

## Enforcement

Every rule an agent must follow, and what fails when it is broken. Add a row each time `/correct` fixes a repeated mistake; drop a row once its mistake can't happen.

| Rule | Enforced by |
|---|---|
| Types check | `npm run typecheck` (`tsc --noEmit`); CI on every PR |
| Code in `app`, `components`, `lib` and `scripts` passes Biome recommended rules (`useTemplate`, `noImgElement` off) | `npm run lint` (`biome.json`); CI on every PR |
| No circular imports; `app`/`components`/`lib` never import devDependencies | `npm run lint` (`.dependency-cruiser.cjs`); CI on every PR |
| Event date grouping, snapshot loading, page titles, JSON-LD and summaries behave | `npm test` (`lib/travel.test.ts`, `lib/seo.test.ts`); CI on every PR |
| The daily data refresh retries short TourAPI outages, saves when details come back empty, and writes nothing when the API stays down | `npm test` (`scripts/fetch-travel-data.test.ts`); CI on every PR |
| The English refresh never fails the run or damages the saved file: API errors, a missing key and missing hours all leave valid data | `npm test` (`scripts/fetch-english-data.test.ts`); CI on every PR |
| Core tasks stay short on a phone: region → theme → place in three taps without scrolling, a typed name opens its place in one tap, directions and nearby places are on the first screen of a place page | `npm run test:smoke` (`e2e/steps.e2e.ts`), `npm test` (`components/suggest.test.ts`, `lib/format.test.ts`); CI on every PR |
| IndexNow gets only pages the deploy added, changed or removed, never the whole site when the sitemap is unreadable, and its key file is published | `npm test` (`scripts/notify-indexnow.test.ts`); CI on every PR |
| English pages: hreflang pairs agree both ways, thin or ended pages stay out of listings and the sitemap, affiliate links carry `rel="sponsored noopener noreferrer"` | `npm test` (`lib/en-travel.test.ts`), `npm run test:smoke`; CI on every PR |
| The built site loads: home, `/events`, and region → place detail render their headings with no console errors or uncaught exceptions, home search returns results, and links prefetch only on hover, press or focus; key pages carry JSON-LD, a description and one h1 | `npm run test:smoke` (`e2e/smoke.e2e.ts`; builds, serves `out/`, runs Playwright); CI on every PR (`smoke` job) |
