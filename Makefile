.PHONY: sync lint typecheck test test-cov fetch-real collect-once validate build-dataset benchmark web-install web-build web-dev serve

sync:
	uv sync --python 3.11 --extra dev --extra framework --extra app

lint:
	uv run ruff check src tests scripts
	uv run ruff format --check src tests scripts

typecheck:
	uv run mypy src

test:
	uv run pytest

test-cov:
	uv run pytest --cov=flowcast --cov-report=term-missing

fetch-real:
	uv run python scripts/fetch_real_data.py

collect-once:
	uv run python scripts/collect.py --config configs/data/jakarta.yaml --once

validate:
	uv run python scripts/validate_data.py --config configs/data/pems_bay.yaml --snapshot pems_bay_raw

build-dataset:
	uv run python scripts/build_dataset.py --config configs/data/pems_bay.yaml --snapshot pems_bay_raw_validated --dataset-version pems_bay_5min_v1

benchmark:
	uv run python scripts/run_benchmark_suite.py --dataset-version pems_bay_5min_v1
	uv run python scripts/export_results.py

web-install:
	cd web && npm install

web-build:
	cd web && npm run build

web-dev:
	cd web && npm run dev

serve:
	uv run uvicorn flowcast.api.app:app --reload --port 8000
