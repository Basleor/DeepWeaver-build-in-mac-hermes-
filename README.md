# DeepWeaver

**AI-assisted writing that preserves your own voice.**
**让 AI 守护你的声音，而不是替你说话。**

DeepWeaver （深构者） is a local-first writing companion for people who want AI to help them think and express themselves more clearly — without letting the AI write *instead* of them. It anchors your core views and real experiences, helps you see how a draft relates to them, and flags passages that drift toward generic, borrowed expression.

[![CI](https://github.com/Basleor/DeepWeaver-build-in-mac-hermes-/actions/workflows/ci.yml/badge.svg)](https://github.com/Basleor/DeepWeaver-build-in-mac-hermes-/actions/workflows/ci.yml)

> Status: **v0.1 alpha**. The offline core (anchors, writings, versions, cognitive map) is covered by automated tests and works without any API key. AI-assisted features require a DeepSeek API key (any OpenAI-compatible endpoint works) and are still being validated with real users. See [Current status](#current-status) and [Known limitations](#known-limitations).

## Why DeepWeaver?

Most AI writing tools optimize for fluent output. DeepWeaver optimizes for *authorship*:

- **Anchors before drafts.** You record the views, experiences, and perspectives that are actually yours. Writing starts from that ground, not from a blank prompt.
- **Guard, don't ghostwrite.** The AI guardian suggests grammar, structure, and expression improvements, and scores how much a draft still sounds like you. It does not rewrite your core content or views.
- **Drift detection.** Passages that sound like generic AI text or borrowed opinion get flagged ("contamination detection") so you can decide, consciously, whether they belong.
- **Local-first by default.** Your anchors and writings live in a local SQLite database. Text is sent to the AI provider only when you explicitly invoke an AI feature.

If you want a tool that generates articles for you, this is not it. If you want a tool that helps your own writing stay yours, that is exactly the point.

## Design philosophy

DeepWeaver comes from a simple observation about writing in the AI era: the scarce resource is no longer fluent text — it is a stable connection to your own thinking. People lose that connection in predictable ways: memory of what they actually experienced fades, half-remembered opinions get replaced by whatever the model (or the feed) said last, and drafts quietly converge toward the average voice. DeepWeaver calls the thing worth protecting your **"thought position" （思想阵地）** — the set of views, experiences, and stances you can honestly call yours — and treats every feature as infrastructure for defending it.

Three principles follow from that, and they constrain the whole design:

1. **Fidelity to the source （忠于原文）.** Your anchors are stored verbatim and never silently rewritten, summarized away, or "improved" by the system. Derived views (maps, scores, reports) are computed *from* the source; the source itself stays untouched and inspectable. If a suggestion cannot be traced back to your own words, it does not get to masquerade as your thought.
2. **Robustness through locality （鲁棒性）.** The core loop — anchors, writings, versions, cognitive map — runs fully offline on a local SQLite database. No account, no cloud dependency, no telemetry. AI features are an optional layer you invoke explicitly, not a toll booth on the writing path. If the network, the provider, or this project disappears tomorrow, your data is still a file on your disk.
3. **Replaceable models （模型可替换）.** The AI layer talks to an OpenAI-compatible endpoint configured by you. DeepSeek is the default because it is cheap and capable for Chinese and English writing tasks, but the product's value — anchors, guarding, versioning — does not depend on any single vendor's model. Swap the endpoint; keep your thought position.

### Where the logic gates come in

The longer-term design adds a second kind of guard: **formal-logic checks** on the writing itself, drawn from the four classical laws of logic — identity （同一律： does the draft still argue the thesis it started with?), non-contradiction （不矛盾律： does it assert both P and not-P?), excluded middle （排中律： has the piece actually taken a position, or is it straddling?), and sufficient reason （充足理由律： are factual claims supported?). A companion design (v3.0, see [Roadmap](ROADMAP.md)) explores these as hard gates with Socratic correction dialogue. In the current alpha, the shipped guard covers voice drift and expression; the logic gates are on the roadmap, honestly labeled as such rather than claimed as done.

## How DeepWeaver differs

| | DeepWeaver | AI second brains (e.g. Khoj) | AI writing generators | Voice-polish skills (e.g. Not-Ai) |
| --- | --- | --- | --- | --- |
| Primary job | Guard your own voice while you write | Answer questions over your notes/docs | Produce finished text for you | Edit AI text so it reads human |
| Source of truth | Your verbatim anchors, local SQLite | Your indexed documents | The model's output | The passage you hand it |
| AI's role | Guardrail: score, flag, suggest — never rewrite views | Retrieval + chat over your corpus | Author | Editor |
| Works offline | Core loop yes; AI features need a key | With local models, yes | No | Depends on host agent |
| What it refuses to do | Ghostwrite your core content | — | Preserve authorship | Disguise authorship |

DeepWeaver is deliberately narrower than a second brain and deliberately more stubborn than a generator. It does one thing: keep the distance between "what I think" and "what the draft says" visible, measurable, and small.

## Features

| Module | What it does | Needs AI key? |
| --- | --- | --- |
| Cognitive anchors | Create anchors for core views/experiences with keywords and emotional tags; check drafts against them | No |
| Cognitive map | Visualizes relationships between anchors (keyword + emotional-tag similarity, optional AI deep analysis) | No (optional) |
| Expression frameworks | Recommends 3–5 frameworks (narrative, argumentative, reflective, …) for an initial idea | Yes |
| Emotion mining | Guiding questions that surface unexpressed emotional layers in a keyword or sentence | Yes |
| AI-guarded writing | Originality score, expression suggestions, contamination flags — your views are never modified | Yes |
| Style analysis | Vocabulary, sentence-pattern, rhetorical, and emotional-spectrum report over your corpus | Yes |
| Versioning | Automatic snapshots, diff summaries, rollback to any version | No |

## Who this is for

- Writers, researchers, and creators who use AI daily and have noticed their drafts starting to sound like everyone else's.
- People building a long-term body of work (essays, a book, a research line) who need their positions to stay consistent — and visibly theirs — over months.
- Anyone who wants their thinking data local, inspectable, and model-independent.

Not for: bulk content generation, SEO article farms, or anyone who wants the AI to have the opinion so they don't have to.

## Quick start (local)

Prerequisites: Python 3.11+, Node.js 20+.

Backend:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # optional: set DEEPSEEK_API_KEY to enable AI features
uvicorn app.main:app --reload --port 8000
```

Frontend (in a second terminal):

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to the backend on port 8000.

Verify the backend:

```bash
curl http://localhost:8000/api/health
# {"status":"ok","version":"0.1.0"}
```

## Quick start (Docker)

```bash
docker compose -f docker/docker-compose.yml up --build
```

Open http://localhost:8080. Data persists in the `deepweaver_data` volume. To enable AI features, export `DEEPSEEK_API_KEY` before starting, or set it in a `.env` file next to the compose file.

## API walkthrough

Create two anchors and ask for the cognitive map (no AI key needed):

```bash
curl -X POST http://localhost:8000/api/anchors \
  -H 'Content-Type: application/json' \
  -d '{"title":"Write from real experience","content":"My best writing starts from things I have actually lived, not borrowed opinions.","keywords":["writing","experience","voice"],"emotional_tags":["honest"]}'

curl -X POST http://localhost:8000/api/anchors \
  -H 'Content-Type: application/json' \
  -d '{"title":"Voice over polish","content":"A rough sentence in my own voice is worth more than a polished sentence that sounds like everyone else.","keywords":["writing","voice"],"emotional_tags":["honest","brave"]}'

curl http://localhost:8000/api/anchors/map
```

Response (IDs trimmed):

```json
{
  "nodes": [
    {"title": "Voice over polish", "keywords": ["writing", "voice"], "emotional_tags": ["honest", "brave"]},
    {"title": "Write from real experience", "keywords": ["writing", "experience", "voice"], "emotional_tags": ["honest"]}
  ],
  "edges": [
    {"weight": 0.6, "relation": "共享关键词 (writing, voice) + 情感共鸣 (honest)"}
  ],
  "graph_density": 1.0,
  "cluster_count": 1
}
```

AI endpoints without a configured key fail clearly instead of crashing:

```bash
curl -X POST http://localhost:8000/api/writing/guard \
  -H 'Content-Type: application/json' -d '{"content":"test draft"}'
# HTTP 503: {"detail":"DEEPSEEK_API_KEY is not configured; AI features are unavailable. ..."}
```

Full interactive API docs are available at http://localhost:8000/docs when the backend is running.

## Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend — React + TypeScript + Vite"]
        UI[Anchors · Writing workspace · Cognitive map · Style report]
    end
    subgraph Backend["Backend — FastAPI"]
        API[Anchors / Writing / Versions APIs]
        MAP[Cognitive map<br/>Jaccard similarity + clustering]
        AI[AI endpoints<br/>guard · frameworks · emotion · style]
    end
    DB[(SQLite<br/>local-first)]
    DS[DeepSeek API<br/>OpenAI-compatible]

    UI -->|/api| API
    API --> DB
    API --> MAP
    MAP --> DB
    AI --> DS
    AI -.->|only when invoked| DB
```

Project layout:

- `app/` — FastAPI backend (`api/`, `core/`, `db/`, `models/`, `services/`)
- `frontend/` — React + TypeScript client (Vite, TailwindCSS, Tiptap editor)
- `tests/` — backend unit + integration tests (pytest)
- `frontend/src/**/*.test.tsx` — frontend component tests (Vitest)
- `docker/` — Dockerfiles, nginx config, compose stack
- `docs/` — original requirements, design notes, and DevTrace build logs from the first development sessions (May 2026)

## Privacy & data handling

- Anchors, writings, and versions are stored in a local SQLite database (`deepweaver.db` by default). Nothing is uploaded anywhere by the core features.
- Text is sent to the configured AI provider (DeepSeek by default, OpenAI-compatible) **only** when you call an AI feature: writing guard, framework generation, emotion mining, style analysis, or the cognitive map's optional deep analysis.
- Your API key is read from `.env` (git-ignored) or the environment. It is never committed to this repository.
- There is no telemetry, analytics, or tracking in this codebase.

## Current status

| Area | State |
| --- | --- |
| Anchors CRUD, writings CRUD, versions/diff/rollback | Implemented; covered by integration tests |
| Cognitive map (built-in similarity) | Implemented; covered by unit + integration tests |
| AI guard / frameworks / emotion / style | Implemented; automated tests cover the no-key 503 path. Live-provider output quality is being validated with real use |
| Frontend pages (anchors, workspace, map, style, frameworks, emotion) | Implemented; production build and component tests pass in CI |
| Docker stack | Builds and smoke-tests in CI; single-user SQLite deployment |
| Multi-user / auth / sync | Not implemented (see roadmap) |

## Known limitations

- **Single-user, no authentication.** DeepWeaver is a personal tool; do not expose it to a public network as-is.
- **AI output depends on the provider.** Guard scores, frameworks, and style reports are model judgments, not ground truth. Malformed provider JSON returns HTTP 502 rather than a partial result.
- **Versioning is snapshot-based.** Diffs summarize length/content change; there is no line-level diff UI yet.
- **Docker deployment is SQLite-only.** The `DATABASE_URL` setting accepts other SQLAlchemy URLs, but non-SQLite drivers are not bundled or tested yet.

## Development

Backend tests:

```bash
pip install -r requirements.txt pytest pytest-asyncio httpx
pytest -q
```

Frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm test
npm run build
```

CI (GitHub Actions) runs backend tests on Python 3.11/3.12, frontend lint/tests/build plus `npm audit`, and a Docker build + health smoke test on every push and pull request.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for the full plan. In short:

- **Now (v0.1 alpha):** restore active maintenance, validate the core writing loop with real use, fix what real use exposes.
- **Next:** guided first-run experience, line-level version diffs, anchor-to-draft consistency view in the writing workspace.
- **Later:** formal-logic guard gates (identity / non-contradiction / sufficient-reason checks), optional multi-device sync, additional AI providers, desktop packaging.

## How I understand this product

*Maintainer's note.*

I built DeepWeaver because I kept catching the same failure in my own writing: after a few rounds with an AI assistant, the draft got smoother and my actual position got blurrier. The sentences were fine. They just weren't mine anymore — and I couldn't point to the moment they stopped being mine.

That experience shaped every design choice here. The anchors exist so that "what I think" is a concrete, inspectable artifact instead of a feeling. The guard scores drafts instead of rewriting them because a score preserves my agency: I see the drift, I decide. Versioning is snapshot-based and honest about it, because watching my own view move across versions — and being able to roll back — matters more than a pretty diff. And the whole core runs offline on SQLite because a tool that guards your thought position should not hold that position hostage to a subscription, an account, or a vendor's roadmap.

I also know what this alpha is not. It is not yet validated by a crowd of writers; the AI features need real-use evidence, and the logic gates in the roadmap are design, not shipped code. I'd rather ship a small, tested, honest core that does the guarding loop well than a broad demo that claims everything. If DeepWeaver helps even a few writers notice the moment their voice starts drifting — and choose, consciously, what to do about it — it is doing its job.

— Xing Liu, maintainer

## Project history

DeepWeaver was designed and first built in May 2026. The original requirements (`docs/requirement.md`) and session-by-session build logs (`docs/DevTrace-*.html`, `docs/DevTrace-V2-spec.md`) are kept in this repository as an honest record of how the product took shape — including the design decision that AI should *guard* a writer's voice rather than replace it. Active maintenance resumed in December 2026; see `CHANGELOG.md`.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first — small, tested, well-described changes are the fastest to merge.

## License

[MIT](LICENSE). Third-party dependencies keep their own licenses.
