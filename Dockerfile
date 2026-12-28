FROM node:22-slim AS web-builder
WORKDIR /web
COPY web/package.json web/package-lock.json* ./
RUN npm ci || npm install
COPY web ./
RUN npm run build

FROM python:3.11-slim
WORKDIR /app
RUN pip install --no-cache-dir uv

COPY pyproject.toml uv.lock README.md ./
COPY src ./src
COPY configs ./configs
COPY scripts ./scripts
COPY --from=web-builder /web/dist ./web/dist

RUN uv sync --frozen --no-dev --extra framework --extra app

EXPOSE 8000
CMD ["uv", "run", "uvicorn", "flowcast.api.app:app", "--host", "0.0.0.0", "--port", "8000"]
