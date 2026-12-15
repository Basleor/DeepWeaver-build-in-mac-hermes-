# Changelog

All notable changes to DeepWeaver are documented here. Dates are the actual
dates the work was done.

## [0.1.0-alpha] — 2026-12-15

Maintenance restored after a pause since May 2026. The version is corrected
to 0.1.0-alpha to match the project's actual maturity (the May 2026 initial
commit was labeled "V1.0.0" before real-user validation).

### Fixed

- Backend now starts without `DEEPSEEK_API_KEY`: core features (anchors,
  writings, versions, cognitive map) work offline, and AI endpoints return a
  clear HTTP 503 until a key is configured. Previously startup crashed with a
  settings validation error.
- Cognitive map endpoint (`GET /api/anchors/map`) was unreachable because the
  `/{anchor_id}` route shadowed it; route registration order is fixed and
  covered by a regression test.
- AI provider failures and malformed provider JSON now return HTTP 502
  instead of an unhandled 500.
- Docker stack rebuilt: the previous compose file pointed at an async
  Postgres driver that was never installed, and the frontend image build
  referenced files outside its build context. The stack now runs the
  local-first SQLite deployment and is smoke-tested in CI.
- SQLite-only `check_same_thread` connect argument is no longer passed to
  non-SQLite database URLs.
- Replaced deprecated `datetime.utcnow()` usage.
- Frontend: removed unused imports flagged by the new ESLint config.

### Added

- README with quick starts, API walkthrough, privacy notes, current status,
  and known limitations.
- ROADMAP.md: validation-gated plan from v0.1 alpha to the formal-logic
  guard gates, written from the project's actual state.
- MIT LICENSE and CONTRIBUTING guide.
- Backend test suite (unit + integration) and frontend component tests;
  previously the `tests/` directories contained no tests.
- GitHub Actions CI: backend tests (Python 3.11/3.12), frontend
  lint/tests/build/audit, Docker build + health smoke test.
- ESLint configuration for the frontend (the `lint` script previously had
  no config to run against).

### Changed

- Frontend toolchain upgraded to Vite 8 / @vitejs/plugin-react 6 / Vitest 5,
  and all Dependabot-flagged dependencies updated to patched versions
  (axios, postcss, react-router, js-yaml, brace-expansion, form-data, and
  transitive fixes). React Router was then upgraded to 7.18.7 after CI's
  audit flagged a high-severity advisory affecting 6.x. Major upgrades of
  React, Tiptap, Tailwind, and ESLint are intentionally deferred to
  separate, dedicated changes.
- Docker images: Python 3.12 backend running as a non-root user with a
  healthcheck; Node 22 frontend build.
- `.env.example` documents that the API key is optional for core use.

## [0.1.0] — 2026-05-26

Initial version: six core modules (cognitive anchors, expression frameworks,
emotion mining, AI-guarded writing, style analysis, versioning) with a
FastAPI backend and React frontend. See `docs/DevTrace-V1.0.html` for the
original build log.
