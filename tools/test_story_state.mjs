import assert from "node:assert/strict";
import { normalizeSavedProgress, resolveDisplayLine } from "../game/runtime/story-state.js";

const lines = [["Narrator", "Opening"], ["Realsifo", "Choose support"]];
const saved = normalizeSavedProgress({
  line: 1,
  flags: { "trusted-support": "adult-support" },
  backlog: [{ speaker: "Shila", text: "I need help." }],
  pendingReply: "Please stay with me."
}, lines.length);

assert.deepEqual(saved, {
  line: 1,
  flags: { "trusted-support": "adult-support" },
  backlog: [{ speaker: "Shila", text: "I need help." }],
  pendingReply: "Please stay with me."
});
assert.deepEqual(resolveDisplayLine(lines, saved), ["Shila", "Please stay with me."]);
assert.deepEqual(resolveDisplayLine(lines, { line: 1, pendingReply: "" }), ["Realsifo", "Choose support"]);
assert.equal(normalizeSavedProgress({ line: 99, flags: [], backlog: "bad" }, 2).line, 2);
assert.deepEqual(normalizeSavedProgress({ line: -4 }, 2).flags, {});
assert.equal(normalizeSavedProgress({ line: "1" }, 2), null);
assert.deepEqual(resolveDisplayLine(lines, { line: 20 }), ["Narrator", ""]);

console.log("PASS: story save validation, choice reply persistence and resume rendering.");
