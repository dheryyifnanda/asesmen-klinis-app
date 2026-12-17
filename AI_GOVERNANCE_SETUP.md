# AI governance deployment checklist

This change deliberately does not enable external clinical providers by default.

## Required Worker secrets

- `CLINICAL_AUDIT_HMAC_KEY`: random secret with at least 32 UTF-8 bytes.
- `CLINICAL_AUDIT_HMAC_KEY_ID`: optional identifier; defaults to `clinical-ai-audit-v1`.
- `GROQ_API_KEY`: only if Groq has passed the organization's privacy, contractual, region and clinical-processing review.

Configured model candidates: Cloudflare Workers AI `@cf/qwen/qwen3.8-27b`; Groq `openai/gpt-oss-120b`. These are model selections for technical validation, not proof of clinical validation or approval.
- Existing `GEMINI_API_KEY` is not used for clinical inference. The current application policy explicitly excludes Gemini Developer API from clinical inference.

Set secrets with Wrangler, never commit values:
```sh
npx wrangler secret put CLINICAL_AUDIT_HMAC_KEY
npx wrangler secret put CLINICAL_AUDIT_HMAC_KEY_ID
npx wrangler secret put GROQ_API_KEY
```

## Approval gates

The clinical route remains fail-closed unless all required flags are explicitly approved:

- `AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED=true`
- Groq: `AI_CLINICAL_GROQ_APPROVED=true`, `AI_CLINICAL_GROQ_MODEL_VALIDATED=true`, and `AI_CLINICAL_GROQ_DPA_APPROVED=true`.
- Cloudflare Workers AI: `AI_CLINICAL_CLOUDFLARE_APPROVED=true`, `AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED=true`, and `AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED=true`.

Clinical inference now requires **both Cloudflare Workers AI and Groq together**. The route fails closed unless both provider gates, the audit HMAC key, and explicit client consent are satisfied. The workflow is: parallel independent analysis by both models → Cloudflare synthesis that reconciles agreement/disagreement → Groq safety/consistency review. No single-provider fallback is allowed for clinical inference. A missing provider, failed synthesis, malformed review, or `PERLU_REVISI` result prevents a verified draft from being returned.

The current production `wrangler.toml` values intentionally keep clinical processing disabled and approval flags false. Do not change them until the controller has verified provider terms, data processing agreements, processing regions, retention, subprocessors, and the required client notice/consent. Gemini remains excluded from clinical inference under the project's current policy review; it can only be used by the separate nonclinical Copilot guardrail.

## Test

```sh
node --experimental-default-type=module --test tests/ai-governance-and-tri-provider.test.mjs tests/clinical-copilot-pipeline.test.mjs
```
