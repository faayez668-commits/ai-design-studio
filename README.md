# AI Design Studio — MVP starter

Arabic-first, responsive public landing page and first interactive workspace.

## Included
- Responsive Arabic RTL landing page.
- Idea development endpoint using OpenAI Responses API.
- Image generation request endpoint using fal.ai queue API.
- Server-side secrets only; no API key is sent to the browser.
- Basic per-IP API rate limit (12 requests/hour per process).

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Put your OpenAI and fal.ai keys in `.env` (never in frontend files).
5. Run `npm start` and open `http://localhost:3000`.

## Important before public launch
This is a starter/MVP, not a production-ready multi-user SaaS yet. Add persistent user authentication, database-backed quotas, abuse protection, monitoring, privacy/terms pages, and billing before opening generation endpoints to the public. Current per-IP limits are temporary and reset when the server restarts. fal.ai model request fields can vary by model; verify `FAL_IMAGE_MODEL` and its input schema in your fal.ai model documentation. The first implementation returns an immediate image if available; queued jobs need status polling to display completed results.
