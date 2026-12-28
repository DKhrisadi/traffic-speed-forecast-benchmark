FROM python:3.11-slim

WORKDIR /app
RUN pip install --no-cache-dir uv

COPY pyproject.toml uv.lock README.md ./
COPY src ./src
COPY configs ./configs
COPY scripts ./scripts
COPY app ./app

RUN uv sync --frozen --no-dev --extra framework --extra app

EXPOSE 8000 8501
CMD ["uv", "run", "uvicorn", "flowcast.api.app:app", "--host", "0.0.0.0", "--port", "8000"]
