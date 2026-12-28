# Contributing to FlowCast

Thank you for contributing to FlowCast.

## Core Research Standards

1. **Lawful data sources only:** Never submit code that bypasses authentication, paywalls, CAPTCHAs, rate limits, or provider terms of service.
2. **Never commit secrets or restricted data:** Do not commit `.env` files, API keys, HAR captures, cookies, or raw commercial traffic payloads.
3. **Preserve temporal integrity:** All preprocessing, feature engineering, and evaluation PRs must maintain strict chronological ordering and pass `tests/leakage/`.
4. **Evidence over complexity:** Report baselines alongside complex models under identical splits and tuning budgets.
5. **Honest geographic provenance:** Never label non-Indonesian benchmark datasets (PEMS-BAY / METR-LA) as Indonesian road validation.

## Development Workflow

```bash
uv sync --python 3.11 --extra dev --extra framework --extra app
uv run ruff check src tests scripts app
uv run mypy src
uv run pytest
```
