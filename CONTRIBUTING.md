# Contributing to DeepWeaver

Thanks for your interest. DeepWeaver is a small, single-maintainer project, so the most helpful contributions are focused and easy to verify.

## Before you start

- For bugs and feature ideas, open an issue first describing the problem, what you expected, and how to reproduce it.
- Check existing issues to avoid duplicates.

## Development setup

Backend:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt pytest pytest-asyncio httpx
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm ci
npm run dev
```

## Making a change

1. Keep the change scoped to one problem.
2. Add or update tests for behavior you change:
   - Backend: `pytest -q`
   - Frontend: `npm run lint && npm test && npm run build`
3. Describe *why* the change is needed in the pull request, not just what changed. Link the issue it addresses.
4. Do not commit secrets, `.env` files, databases, or personal writing content. Test fixtures must use synthetic text.

## What gets merged fastest

- Bug fixes with a regression test
- Documentation fixes that match verified behavior
- Small UX improvements with before/after explanation

Large features and architecture changes are welcome as issues first, so we can agree on direction before code is written.
