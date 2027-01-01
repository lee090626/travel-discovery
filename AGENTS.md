<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# travel-discovery

한국관광공사 TourAPI 데이터로 만드는 여행지 사이트(한국어, `/en` 영문). Next.js 정적 export이고 서버와 DB가 없다.

## Commands

```bash
npm ci
npm run dev
npm run typecheck && npm run lint && npm test
npm run test:smoke   # 빌드한 사이트를 Playwright로 확인
```

## Structure

- `app/`: 언어마다 라우트 하나. 새 페이지는 `components/pages-ko.tsx`, `components/pages-en.tsx` 목록에 더한다
- `lib/`: 데이터 읽기, SEO, 제휴 링크
- `data/`: 빌드가 읽는 스냅샷과 직접 고른 목록
- `scripts/`: 데이터 수집, IndexNow 알림
- `docs/glossary.md`: 용어와 노출 기준. 도메인 작업 전에 읽는다(`docs/agents/domain.md`)
- 이슈는 GitHub Issues: `docs/agents/issue-tracker.md`

## Don't

- `data/kto-snapshot*.json`을 손으로 고치지 않는다. 매일 03:00 KST에 `refresh-travel-data.yml`이 갱신해 main에 올린다.
- `SITE_URL`을 한쪽만 바꾸지 않는다. Cloudflare Pages 빌드와 `refresh-travel-data.yml`이 같아야 한다.
- 루트에 `*.md`를 만들지 않는다. `AGENTS.md`와 `CLAUDE.md` 말고는 gitignore된다.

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

Every rule an agent must follow, and what fails when it is broken. All run in CI on every PR. Add a row each time `/correct` fixes a repeated mistake; drop a row once its mistake can't happen.

| Rule | Enforced by |
|---|---|
| Types check | `npm run typecheck` |
| Biome recommended rules pass (`useTemplate`, `noImgElement` off) | `npm run lint` |
| No circular imports; `app`/`components`/`lib` never import devDependencies | `npm run lint` |
| Event date grouping, snapshot loading, titles, JSON-LD and summaries behave | `lib/travel.test.ts`, `lib/seo.test.ts` |
| Data refresh retries short TourAPI outages, saves when details come back empty, writes nothing when the API stays down | `scripts/fetch-travel-data.test.ts` |
| English refresh never fails the run or damages the saved file | `scripts/fetch-english-data.test.ts` |
| On a phone: region → theme → place in three taps without scrolling, a typed name opens its place in one tap, directions and nearby places on the first screen of a place page | `e2e/steps.e2e.ts`, `components/suggest.test.ts`, `lib/format.test.ts` |
| IndexNow gets only added, changed or removed pages, never the whole site when the sitemap is unreadable; its key file is published | `scripts/notify-indexnow.test.ts` |
| English pages: hreflang pairs agree both ways, thin or ended pages stay out of listings and the sitemap, affiliate links carry `rel="sponsored noopener noreferrer"` | `lib/en-travel.test.ts`, `npm run test:smoke` |
| Built site loads without console errors, home search returns results, links prefetch only on hover, press or focus; key pages carry JSON-LD, a description and one h1 | `e2e/smoke.e2e.ts` |
