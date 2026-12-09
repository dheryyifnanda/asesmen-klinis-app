"use strict";

// HMAC primitives for the future clinical-audit integrity rollout.
// This module is deliberately not wired into Worker routes or Durable Object writes.
// Production activation requires the secret, checkpoint, and rollout gates in
// docs/CLINICAL-AUDIT-HMAC-RUNBOOK.md.

const AUDIT_INTEGRITY_VERSION = 1;
const AUDIT_DOMAIN = "asesmen-klinis-app:clinical-audit";
const GENESIS_MAC = "GENESIS";

function bytesFromKey(key) {
  if (key instanceof Uint8Array) return key;
  if (typeof key === "string" && key.length) return new TextEncoder().encode(key);
  throw new TypeError("AUDIT_HMAC_KEY_INVALID");
}

function normalizeEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    throw new TypeError("AUDIT_EVENT_INVALID");
  }
  const fields = Array.isArray(event.fields)
    ? event.fields.map(value => String(value)).sort()
    : [];
  return {
    at: String(event.at || ""),
    actor: String(event.actor || ""),
    action: String(event.action || ""),
    fields
  };
}

// Explicit array serialization makes canonicalization independent of object-key order.
function canonicalAuditPayload({ clientId, sequence, keyId, previousMac, event }) {
  if (typeof clientId !== "string" || !clientId.trim()) throw new TypeError("AUDIT_CLIENT_ID_INVALID");
  if (!Number.isSafeInteger(sequence) || sequence < 1) throw new TypeError("AUDIT_SEQUENCE_INVALID");
  if (typeof keyId !== "string" || !keyId.trim()) throw new TypeError("AUDIT_KEY_ID_INVALID");
  if (typeof previousMac !== "string" || !previousMac) throw new TypeError("AUDIT_PREVIOUS_MAC_INVALID");
  return JSON.stringify([
    AUDIT_DOMAIN,
    AUDIT_INTEGRITY_VERSION,
    clientId,
    sequence,
    keyId,
    previousMac,
    normalizeEvent(event)
  ]);
}

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new TypeError("AUDIT_MAC_ENCODING_INVALID");
  }
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function importHmacKey(key, cryptoProvider) {
  if (key && typeof key === "object" && key.type === "secret" && key.algorithm?.name === "HMAC") {
    return key;
  }
  return cryptoProvider.subtle.importKey(
    "raw",
    bytesFromKey(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function createClinicalAuditEnvelope({ clientId, sequence, keyId, previousMac = GENESIS_MAC, event, key }, cryptoProvider = globalThis.crypto) {
  if (!cryptoProvider?.subtle) throw new Error("AUDIT_CRYPTO_UNAVAILABLE");
  const payload = canonicalAuditPayload({ clientId, sequence, keyId, previousMac, event });
  const cryptoKey = await importHmacKey(key, cryptoProvider);
  const signature = await cryptoProvider.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(payload));
  return {
    integrityVersion: AUDIT_INTEGRITY_VERSION,
    sequence,
    keyId,
    previousMac,
    event: normalizeEvent(event),
    mac: toBase64Url(new Uint8Array(signature))
  };
}

async function verifyClinicalAuditEnvelope({ clientId, envelope, keys }, cryptoProvider = globalThis.crypto) {
  if (!cryptoProvider?.subtle) return { status: "verification_unavailable" };
  if (!envelope || envelope.integrityVersion !== AUDIT_INTEGRITY_VERSION) {
    return { status: "legacy_unverified" };
  }
  const key = keys && keys[envelope.keyId];
  if (!key) return { status: "unverifiable_key", sequence: envelope.sequence, keyId: envelope.keyId };
  try {
    const payload = canonicalAuditPayload({
      clientId,
      sequence: envelope.sequence,
      keyId: envelope.keyId,
      previousMac: envelope.previousMac,
      event: envelope.event
    });
    const cryptoKey = await importHmacKey(key, cryptoProvider);
    const valid = await cryptoProvider.subtle.verify(
      "HMAC",
      cryptoKey,
      fromBase64Url(envelope.mac),
      new TextEncoder().encode(payload)
    );
    return { status: valid ? "verified" : "tampered", sequence: envelope.sequence, keyId: envelope.keyId };
  } catch {
    return { status: "tampered", sequence: envelope.sequence, keyId: envelope.keyId };
  }
}

async function verifyClinicalAuditChain({ clientId, envelopes, keys, expectedFirstSequence }, cryptoProvider = globalThis.crypto) {
  if (!Array.isArray(envelopes)) return { status: "verification_unavailable", checked: 0, complete: false };
  let previousMac = GENESIS_MAC;
  let expectedSequence = Number.isSafeInteger(expectedFirstSequence) ? expectedFirstSequence : null;
  let checked = 0;
  for (const envelope of envelopes) {
    if (!envelope || envelope.integrityVersion !== AUDIT_INTEGRITY_VERSION) {
      return { status: "legacy_unverified", checked, complete: false, sequence: envelope?.sequence ?? null };
    }
    if (expectedSequence === null) expectedSequence = envelope.sequence;
    if (envelope.sequence !== expectedSequence || envelope.previousMac !== previousMac) {
      return { status: "tampered", checked, complete: false, sequence: envelope.sequence };
    }
    const result = await verifyClinicalAuditEnvelope({ clientId, envelope, keys }, cryptoProvider);
    if (result.status !== "verified") return { ...result, checked, complete: false };
    previousMac = envelope.mac;
    expectedSequence += 1;
    checked += 1;
  }
  return { status: "verified", checked, complete: true, firstSequence: envelopes[0]?.sequence ?? null, lastSequence: envelopes.at(-1)?.sequence ?? null };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    AUDIT_INTEGRITY_VERSION,
    AUDIT_DOMAIN,
    GENESIS_MAC,
    canonicalAuditPayload,
    createClinicalAuditEnvelope,
    verifyClinicalAuditEnvelope,
    verifyClinicalAuditChain
  };
}
