import test from "node:test";
import assert from "node:assert/strict";
import { anthropicProviderStatus, ANTHROPIC_DEFAULT_MODEL } from "../anthropic-adapter.js";

test("Anthropic remains blocked unless all server-side gates pass", () => {
  assert.equal(anthropicProviderStatus({}), "blocked_external_providers_disabled");
  assert.equal(anthropicProviderStatus({AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true"}), "blocked_pending_clinical_data_processing_approval");
  assert.equal(anthropicProviderStatus({AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",AI_ANTHROPIC_CLINICAL_APPROVED:"true"}), "blocked_pending_model_validation");
  assert.equal(anthropicProviderStatus({AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",AI_ANTHROPIC_CLINICAL_APPROVED:"true",AI_ANTHROPIC_MODEL_VALIDATED:"true"}), "blocked_not_selected_as_provider");
  assert.equal(anthropicProviderStatus({AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",AI_ANTHROPIC_CLINICAL_APPROVED:"true",AI_ANTHROPIC_MODEL_VALIDATED:"true",AI_CLINICAL_PRIMARY_PROVIDER:"anthropic"}), "blocked_missing_credential");
  assert.equal(anthropicProviderStatus({AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",AI_ANTHROPIC_CLINICAL_APPROVED:"true",AI_ANTHROPIC_MODEL_VALIDATED:"true",AI_CLINICAL_PRIMARY_PROVIDER:"anthropic",ANTHROPIC_API_KEY:"test-only"}), "ready_client_consent_still_required");
  assert.equal(anthropicProviderStatus({AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"false",AI_ANTHROPIC_CLINICAL_APPROVED:"true",AI_ANTHROPIC_MODEL_VALIDATED:"true",AI_CLINICAL_PRIMARY_PROVIDER:"anthropic",ANTHROPIC_API_KEY:"test-only"}), "blocked_external_providers_disabled");
});
test("adapter uses a currently documented Haiku model identifier", () => {
  assert.equal(ANTHROPIC_DEFAULT_MODEL, "claude-haiku-4-5-20251001");
});
