"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const {
  canonicalAuditPayload,
  createClinicalAuditEnvelope,
  verifyClinicalAuditEnvelope,
  verifyClinicalAuditChain,
  GENESIS_MAC
} = require("../clinical-audit-hmac.js");

const keyV1 = new Uint8Array(32).fill(7);
const keyV2 = new Uint8Array(32).fill(9);
const keys = { "test-key-v1": keyV1, "test-key-v2": keyV2 };
const event = { at: "2026-12-10T00:00:00.000Z", actor: "synthetic-reviewer", action: "synthetic-save", fields: ["score", "status"] };

test("canonical audit payload is stable across object key order and field order", () => {
  const a = canonicalAuditPayload({ clientId: "CLI-TEST-HMAC", sequence: 1, keyId: "test-key-v1", previousMac: GENESIS_MAC, event });
  const b = canonicalAuditPayload({
    event: { fields: ["status", "score"], action: "synthetic-save", actor: "synthetic-reviewer", at: "2026-12-10T00:00:00.000Z" },
    previousMac: GENESIS_MAC, keyId: "test-key-v1", sequence: 1, clientId: "CLI-TEST-HMAC"
  });
  assert.equal(a, b);
});

test("HMAC envelope verifies and identifies its key version", async () => {
  const envelope = await createClinicalAuditEnvelope({
    clientId: "CLI-TEST-HMAC", sequence: 1, keyId: "test-key-v1", event, key: keyV1
  }, webcrypto);
  assert.equal((await verifyClinicalAuditEnvelope({ clientId: "CLI-TEST-HMAC", envelope, keys }, webcrypto)).status, "verified");
  assert.equal((await verifyClinicalAuditEnvelope({ clientId: "CLI-TEST-HMAC", envelope, keys: {} }, webcrypto)).status, "unverifiable_key");
});

test("event, sequence, client partition, predecessor, and MAC tampering are rejected", async () => {
  const envelope = await createClinicalAuditEnvelope({
    clientId: "CLI-TEST-HMAC", sequence: 1, keyId: "test-key-v1", event, key: keyV1
  }, webcrypto);
  const variants = [
    { ...envelope, event: { ...envelope.event, action: "altered" } },
    { ...envelope, sequence: 2 },
    { ...envelope, previousMac: "altered-predecessor" },
    { ...envelope, mac: envelope.mac.slice(0, -1) + (envelope.mac.endsWith("A") ? "B" : "A") }
  ];
  for (const changed of variants) {
    assert.equal((await verifyClinicalAuditEnvelope({ clientId: "CLI-TEST-HMAC", envelope: changed, keys }, webcrypto)).status, "tampered");
  }
  assert.equal((await verifyClinicalAuditEnvelope({ clientId: "CLI-OTHER", envelope, keys }, webcrypto)).status, "tampered");
});

test("full signed chain verifies across key rotation", async () => {
  const first = await createClinicalAuditEnvelope({
    clientId: "CLI-TEST-HMAC", sequence: 10, keyId: "test-key-v1", event, key: keyV1
  }, webcrypto);
  const second = await createClinicalAuditEnvelope({
    clientId: "CLI-TEST-HMAC", sequence: 11, keyId: "test-key-v2",
    previousMac: first.mac, event: { ...event, action: "synthetic-review" }, key: keyV2
  }, webcrypto);
  const result = await verifyClinicalAuditChain({
    clientId: "CLI-TEST-HMAC", envelopes: [first, second], keys, expectedFirstSequence: 10
  }, webcrypto);
  assert.deepEqual(result, { status: "verified", checked: 2, complete: true, firstSequence: 10, lastSequence: 11 });
});

test("chain gaps, broken links, unknown keys, and legacy records never pass as verified", async () => {
  const first = await createClinicalAuditEnvelope({
    clientId: "CLI-TEST-HMAC", sequence: 1, keyId: "test-key-v1", event, key: keyV1
  }, webcrypto);
  const gap = await createClinicalAuditEnvelope({
    clientId: "CLI-TEST-HMAC", sequence: 3, keyId: "test-key-v1", previousMac: first.mac, event, key: keyV1
  }, webcrypto);
  assert.equal((await verifyClinicalAuditChain({ clientId: "CLI-TEST-HMAC", envelopes: [first, gap], keys }, webcrypto)).status, "tampered");
  assert.equal((await verifyClinicalAuditChain({ clientId: "CLI-TEST-HMAC", envelopes: [first], keys: {} }, webcrypto)).status, "unverifiable_key");
  assert.equal((await verifyClinicalAuditChain({ clientId: "CLI-TEST-HMAC", envelopes: [{ at: event.at }] , keys }, webcrypto)).status, "legacy_unverified");
});
