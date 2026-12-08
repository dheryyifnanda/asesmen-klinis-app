# General AI Assistant

## Scope

The floating AI Assistant is a general-purpose chat feature for authenticated counselors. It is separate from `/api/ai-clinical-assistant` and must not be used to analyze identifiable client data, assessment responses, clinical notes, or reports.

- No client/session/report context is loaded into assistant requests.
- Conversation history exists only in the browser page memory and is not persisted by the Worker.
- The Worker requires a privacy acknowledgement and rejects common high-confidence identifier patterns (email, Indonesian mobile number, 16-digit number, application client ID, and explicit client-record labels). This is a safety filter, not a complete DLP system; users must still never submit client information.
- The Worker authenticates counselors and applies separate Durable Object rate limits: 15 automatic requests and 3 comparison requests per counselor per 10 minutes.
- The system prompt limits the assistant to general education and prohibits diagnosis or individual clinical decisions.

## Provider activation

The owner-approved configuration in `wrangler.toml` enables only OpenAI, Google Gemini, and Cloudflare Workers AI. Anthropic is explicitly excluded in both configuration and provider routing:

- `AI_ASSISTANT_OPENAI_ENABLED = "true"`
- `AI_ASSISTANT_GEMINI_ENABLED = "true"`
- `AI_ASSISTANT_CLOUDFLARE_ENABLED = "true"`
- `AI_ASSISTANT_ANTHROPIC_ENABLED = "false"` (hard-excluded from routing and comparison)

Enable a provider only after reviewing its current terms, privacy, retention, region, and billing. API keys must be stored as Cloudflare Worker Secrets, never in browser code or `wrangler.toml`:

- `OPENAI_API_KEY`
- `GEMINI_API_KEY`

Cloudflare Workers AI uses the existing `AI` binding and the configured model `@cf/openai/gpt-oss-20b`, which was present in the account model catalog at configuration time.

The automatic provider order is:

`openai,gemini,cloudflare`

Auto mode tries enabled/configured providers in order and uses the next one only after a failure. Compare mode sends the same general prompt to every enabled/configured provider in parallel. Comparison can incur usage charges from every provider that receives the request.

## Operational checks

- `GET /api/assistant/status` reports provider availability without revealing credentials.
- `POST /api/assistant/chat` accepts `mode: "automatic"` or `mode: "compare"`.
- The assistant UI appears only after counselor authentication, inside the counselor dashboard. It is hidden from client questionnaire routes.
- The assistant does not write to `ASESMEN_KV` and must not be coupled to clinical report generation or finalization.
- Clinical provider gates remain separate. Do not enable `AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED` to activate this general assistant.
