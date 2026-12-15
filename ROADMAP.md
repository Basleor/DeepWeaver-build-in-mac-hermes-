# DeepWeaver Roadmap

This roadmap is written from the project's actual state, not from aspiration.
Items are ordered by what real use needs next. Dates are targets, not promises;
the validation gates matter more than the calendar.

## Principles that constrain the roadmap

1. **Fidelity to the source （忠于原文）** — anchors stay verbatim; derived views never overwrite them.
2. **Robustness through locality （鲁棒性）** — the core loop must keep working offline on local data.
3. **Replaceable models （模型可替换）** — no feature may hard-depend on one vendor's model.

Any feature that violates one of these does not ship, however attractive it looks.

## Now — v0.1 alpha (December 2026)

Goal: a runnable, tested, honestly-versioned core that real writing can be done with.

- [x] Backend starts without an API key; core features work offline, AI endpoints return a clear 503
- [x] Cognitive-map routing fix with regression test
- [x] Backend test suite (unit + integration) and frontend component tests
- [x] GitHub Actions CI: backend (Python 3.11/3.12), frontend lint/test/build/audit, Docker build + health smoke
- [x] Dependency security updates consolidated (11 Dependabot PRs reviewed)
- [x] README, MIT LICENSE, CONTRIBUTING, CHANGELOG
- [ ] **Real-use validation**: maintainer completes at least 3 full writing loops (anchor → framework → guard → own revision); defects found become issues, get fixed, and are re-verified. This gate decides what v0.2 prioritizes.

## Next — v0.2 (after real-use validation)

Goal: make the guarding loop visible inside the writing workspace, not just in reports.

- Guided first-run: create your first anchor and see the cognitive map in under two minutes
- Anchor-to-draft consistency view: while writing, see which anchors the current draft supports, ignores, or contradicts
- Line-level version diffs (replace snapshot summaries in the UI)
- Guard history: track originality/contamination scores across versions of one piece, so drift becomes a curve you can read
- DevTrace V2: interactive build-log page from `docs/DevTrace-V2-spec.md`, so new contributors can see how the product took shape

## Later — v0.3 (design exists, code does not)

Goal: add formal-logic guard gates next to the voice guard. A companion design
(v3.0) specifies these as hard gates with Socratic correction dialogue; they
will be ported incrementally, each behind its own tests, only after v0.2's
loop is proven in real use.

- Identity gate （同一律）: intent-drift detection — does the draft still argue its stated thesis?
- Non-contradiction gate （不矛盾律）: proposition-graph check for P and not-P in one piece
- Sufficient-reason gate （充足理由律）: factual-claim support check (Facts-RAG style, sources shown)
- Excluded-middle gate （排中律）: position-taking check at outline stage — flag straddling, force a stance or an explicit "undecided"
- Concept gate: core concepts must carry intension + extension before outline generation

## Someday / maybe

- Optional multi-device sync (local-first sync, e.g. file-based or CRDT — only if it preserves principle 2)
- Additional AI providers beyond OpenAI-compatible endpoints (local models via Ollama first)
- Desktop packaging (single-binary or Tauri shell) for non-developer writers
- Multi-user support — only with a real auth design; not a checkbox feature

## Explicitly not planned

- Ghostwriting / full-article generation. DeepWeaver guards; it does not author.
- Cloud accounts as a requirement for the core loop.
- Telemetry or usage analytics.

## How priorities change

Real-use evidence outranks this document. If validation shows writers bounce
off a step, that step moves up. If a roadmap item stops serving the guarding
loop, it gets cut and the cut is recorded here with a reason.
