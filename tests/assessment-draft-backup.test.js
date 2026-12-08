const test = require("node:test");
const assert = require("node:assert/strict");
const backup = require("../assessmentDraftBackup.js");

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

test("backs up a draft and snapshots the previous version before replacement", () => {
  const storage = memoryStorage();
  backup.save("CLI-TEST-001", "sesi3", { content: "Draf pertama", sections: { a: "lama" } }, storage);
  const saved = backup.save("CLI-TEST-001", "sesi3", { content: "Draf kedua", sections: { a: "baru" } }, storage);
  assert.equal(saved.currentDraft.content, "Draf kedua");
  assert.equal(saved.previousSnapshot.content, "Draf pertama");
});

test("restores the previous snapshot and retains the replaced draft as the next snapshot", () => {
  const storage = memoryStorage();
  backup.save("CLI-TEST-002", "sesi2", { content: "Sebelum" }, storage);
  backup.save("CLI-TEST-002", "sesi2", { content: "Sesudah" }, storage);
  const restored = backup.restorePrevious("CLI-TEST-002", "sesi2", storage);
  assert.equal(restored.content, "Sebelum");
  assert.equal(backup.read("CLI-TEST-002", "sesi2", storage).previousSnapshot.content, "Sesudah");
});

test("isolates clients and sessions and rejects invalid identifiers", () => {
  const storage = memoryStorage();
  backup.save("CLI-TEST-003", "sesi1", { content: "Sesi satu" }, storage);
  assert.equal(backup.read("CLI-TEST-004", "sesi1", storage), null);
  assert.equal(backup.read("CLI-TEST-003", "sesi2", storage), null);
  assert.equal(backup.keyFor("../bad", "sesi1"), "");
});

test("does not write when payload exceeds the bounded session backup size", () => {
  const storage = memoryStorage();
  const result = backup.save("CLI-TEST-005", "sesi1", { content: "x".repeat(180001) }, storage);
  assert.equal(result, null);
  assert.equal(backup.read("CLI-TEST-005", "sesi1", storage), null);
});
