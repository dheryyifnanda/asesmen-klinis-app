# General AI Assistant / Copilot

## Scope

The floating Copilot is a general-purpose knowledge, productivity, and application-navigation assistant for authenticated counselors. It is separate from `/api/ai-clinical-assistant`.

Capabilities:
- General knowledge and educational explanations, including non-individualized psychology/psychiatry education.
- Writing, planning, and other general productivity tasks.
- External web search through OpenAI Responses API hosted `web_search`, with source URLs returned to the UI and `store: false`.
- Local, deterministic navigation to Ringkasan, Alat Test Psikologi, LGBTQ+ dan HIV Awareness, Hasil Asesmen, and Rekam Klinis. Navigation is executed in the browser and makes no provider request.

It is not an assistant for client-specific clinical analysis and must not be used with names, identifiers, assessment responses, clinical notes, records, or reports.

## Production provider configuration

| Provider | General assistant state | Current model |
|---|---|---|
| OpenAI | Enabled | `gpt-4.1-mini` |
| Google Gemini | Enabled | `gemini-3.5-flash-lite` |
| Cloudflare Workers AI | Enabled | `@cf/openai/gpt-oss-20b` |
| Anthropic | Disabled | Not used |

Automatic provider order is `gemini,openai,cloudflare` (Gemini first, OpenAI second, Cloudflare Workers AI last). Auto mode tries only enabled/configured providers in this order and falls back after a failure. Compare mode calls all enabled/configured providers in parallel; each successful request may incur its own usage charges. The dedicated web-search mode uses `AI_ASSISTANT_WEB_SEARCH_MODEL=gpt-6.2-astra` and requires OpenAI's `OPENAI_API_KEY`.

Provider enablement flags in `wrangler.toml` are separate from credential configuration. OpenAI and Gemini keys are Cloudflare Worker Secrets; Cloudflare Workers AI uses the `AI` binding. Never move provider credentials into browser files, static assets, or `wrangler.toml`.

## Privacy and operational limits

- Counselor authentication is required for `GET /api/assistant/status` and `POST /api/assistant/chat`.
- Before a provider request, the counselor must actively check the privacy acknowledgement in the Copilot composer; the UI sends the checked state rather than assuming consent. Local menu navigation does not need this acknowledgement because it makes no provider request.
- The server rejects several high-confidence PII patterns (email, phone, national ID patterns, app client IDs, and explicit client-record phrases), but this is not a complete DLP system. The acknowledgement is not permission to submit client data.
- No client/session/report context is loaded into assistant requests. The Worker does not query client records and does not persist chat in KV.
- Conversation history and an optional single text-file attachment are held in browser memory only and are cleared when the UI session is cleared or the counselor session expires.
- The composer accepts TXT, MD, CSV, JSON, and LOG files up to 12 KB and 3,500 extracted characters. Text is read locally in the browser, then included in the acknowledged Copilot request; it is not stored in KV or another application database. PDF, DOCX, spreadsheets, images, and other binary formats are not supported by this text-only attachment flow.
- Attachments are for non-clinical/general material only. The existing privacy acknowledgement and server-side high-confidence client-data filter still apply; the filter is not a complete DLP system. Never attach client identifiers, assessment answers, reports, SOAP notes, or other health/clinical information.
- The Worker applies separate Durable Object rate limits: 15 auto/web-search requests and 3 comparison requests per counselor per 10 minutes.
- The UI appears only after counselor authentication in the counselor dashboard and is hidden from client questionnaire routes.
- Source URLs returned by web search are restricted to HTTPS links in the UI.
- Provider failures expose safe status/code diagnostics; do not log prompt content, responses, identifiers, or secret values.

## Clinical boundary

`AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED=false` and `AI_CLINICAL_PROVIDER_APPROVAL_REQUIRED=true` remain enforced. General Assistant provider flags do not enable clinical inference. Gemini clinical processing is restricted by the provider's healthcare terms; Anthropic clinical processing remains behind separate approval and client-consent gates; Cloudflare clinical inference remains not approved. No general Copilot mode may access client records or report-generation payloads.

Deterministic instrument scoring and critical safety flags remain outside generative AI. Human examiners retain clinical judgment and final report approval.

## Tests

Regression tests live in:
- `tests/general-ai-assistant.test.js`
- `tests/general-assistant-adapters.test.mjs`
- `tests/clinical-ai-routing.test.js`

Run with:
```bash
node --test tests/*.test.js tests/*.test.mjs
```
