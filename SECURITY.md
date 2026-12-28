# Security Policy

## Reporting a Vulnerability

If you discover a security issue, accidental secret exposure, or a data-governance violation in FlowCast, please report it responsibly via email to `daff42246@gmail.com` instead of opening a public issue.

## Security & Credential Rules

- Store API keys (`TOMTOM_API_KEY`, `HERE_API_KEY`) exclusively in local `.env` files or secret managers.
- Never commit `.env`, `.har`, `.cookie`, or raw commercial API responses to Git.
- Treat all external HTTP payloads as untrusted input validated through strict Pydantic schemas.
- Public API routes never return provider credentials or raw third-party payloads.
