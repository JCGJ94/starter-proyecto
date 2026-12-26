import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import path from "node:path";
import {
  buildInvocation,
  extractFinalText,
  MAX_FINAL_BYTES,
  getRoleTools,
  runChild,
  serializeWriters,
  validateRequest,
} from "../.pi/extensions/portable-agents-core.mjs";

const root = "C:/workspace/project";
// Absolute on the system that runs the test: a "C:/" path is relative on Linux and macOS.
const plannerPrompt = path.resolve("/workspace/project/.pi/agents/planner.md");
const explorerPrompt = path.resolve("/project/explorer.md");

test("accepts exactly the four declared roles and nonblank bounded tasks", () => {
  assert.deepEqual(validateRequest("explorer", " inspect "), { role: "explorer", task: "inspect" });
  assert.throws(() => validateRequest("unknown", "task"), /role/i);
  assert.throws(() => validateRequest("planner", " \n "), /blank/i);
  assert.throws(() => validateRequest("planner", "x".repeat(20_001)), /too long/i);
});

test("assigns explicit role-specific builtin allowlists", () => {
  assert.deepEqual(getRoleTools("explorer"), ["read", "grep", "find", "ls"]);
  assert.deepEqual(getRoleTools("planner"), ["read", "grep", "find", "ls", "edit", "write"]);
  assert.deepEqual(getRoleTools("implementer"), ["read", "grep", "find", "ls", "edit", "write", "bash"]);
  assert.deepEqual(getRoleTools("verifier"), ["read", "grep", "find", "ls", "bash"]);
  assert.throws(() => getRoleTools("other"), /role/i);
});

test("builds isolated child arguments with absolute role prompt, model and no recursion", () => {
  const call = buildInvocation({
    role: "planner", task: "plan this", promptPath: plannerPrompt,
    model: "provider/model", currentScript: "C:/pi/dist/cli.js", execPath: "C:/node.exe", exists: () => true,
  });
  assert.equal(call.command, "C:/node.exe");
  assert.deepEqual(call.args, [
    "C:/pi/dist/cli.js", "--mode", "json", "-p", "--no-session", "--no-extensions",
    "--no-skills", "--no-prompt-templates", "--tools", "read,grep,find,ls,edit,write",
    "--append-system-prompt", plannerPrompt, "--model", "provider/model",
    "--", "Task: plan this",
  ]);
  assert.deepEqual(buildInvocation({
    role: "explorer", task: "inspect", promptPath: explorerPrompt, currentScript: "missing.js",
    execPath: "C:/node.exe", exists: () => false,
  }), { command: "pi", args: [
    "--mode", "json", "-p", "--no-session", "--no-extensions", "--no-skills", "--no-prompt-templates",
    "--tools", "read,grep,find,ls", "--append-system-prompt", explorerPrompt, "--", "Task: inspect",
  ] });
});

test("requires settled JSONL with a valid final assistant message", () => {
  const message = { role: "assistant", stopReason: "stop", content: [{ type: "text", text: " report " }] };
  const messageEnd = JSON.stringify({ type: "message_end", message });
  const settled = JSON.stringify({ type: "agent_settled" });
  assert.throws(() => extractFinalText([messageEnd]), /settled/i);
  assert.equal(extractFinalText([messageEnd, settled]), "report");
  assert.equal(extractFinalText([JSON.stringify({ type: "agent_end" }), messageEnd, settled]), "report");
  assert.throws(() => extractFinalText(["not json", settled]), /malformed/i);
  assert.throws(() => extractFinalText([settled]), /empty/i);
  assert.throws(() => extractFinalText([JSON.stringify({ type: "message_end", message: { ...message, stopReason: "error" } }), settled]), /failed/i);
  assert.throws(() => extractFinalText([JSON.stringify({ type: "message_end", message: { ...message, stopReason: "length" } }), settled]), /stop/i);
  assert.throws(() => extractFinalText([JSON.stringify({ type: "message_end", message: { ...message, stopReason: "toolUse" } }), settled]), /stop/i);
  assert.throws(() => extractFinalText([JSON.stringify({ type: "message_end", message: { ...message, stopReason: "deferred" } }), settled]), /stop/i);
  const longMessage = JSON.stringify({ type: "message_end", message: { ...message, content: [{ type: "text", text: "x".repeat(MAX_FINAL_BYTES + 10) }] } });
  assert.ok(Buffer.byteLength(extractFinalText([longMessage, settled]), "utf8") <= MAX_FINAL_BYTES);
  const unicodeSeparator = JSON.stringify({ type: "message_end", message: { ...message, content: [{ type: "text", text: "a\u2028b" }] } });
  assert.equal(extractFinalText(`${unicodeSeparator}\n${settled}`.split("\n")), "a\u2028b");
});

test("bounds accumulated process output and terminates on timeout or abort", async () => {
  const spawnFake = (_command, _args, options) => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => { child.killed = true; queueMicrotask(() => child.emit("close", null)); };
    queueMicrotask(() => {
      child.stdout.emit("data", Buffer.from(`${JSON.stringify({ type: "message_end", message: { role: "assistant", stopReason: "stop", content: [{ type: "text", text: "z".repeat(300) }] } })}\n`));
      child.emit("close", 0);
    });
    assert.equal(options.shell, false);
    return child;
  };
  await assert.rejects(runChild({ command: "pi", args: [], cwd: root, timeoutMs: 1_000, maxOutputBytes: 128, spawn: spawnFake }), /limit/i);

  const failingChild = () => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter(); child.stderr = new EventEmitter();
    child.kill = () => {};
    queueMicrotask(() => { child.stderr.emit("data", Buffer.from("failure detail")); child.emit("close", 2); });
    return child;
  };
  await assert.rejects(runChild({ command: "pi", args: [], cwd: root, spawn: failingChild }), /code 2.*failure detail/i);
  const stderrFlood = () => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter(); child.stderr = new EventEmitter();
    child.kill = () => queueMicrotask(() => child.emit("close", null));
    queueMicrotask(() => child.stderr.emit("data", Buffer.from("e".repeat(129))));
    return child;
  };
  await assert.rejects(runChild({ command: "pi", args: [], cwd: root, maxOutputBytes: 128, spawn: stderrFlood }), /stderr.*limit/i);

  let killed = false;
  const neverEnding = () => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter(); child.stderr = new EventEmitter();
    child.kill = () => { killed = true; queueMicrotask(() => child.emit("close", null)); };
    return child;
  };
  await assert.rejects(runChild({ command: "pi", args: [], cwd: root, timeoutMs: 10, spawn: neverEnding }), /timed out/i);
  assert.equal(killed, true);

  killed = false;
  const controller = new AbortController();
  const aborted = runChild({ command: "pi", args: [], cwd: root, signal: controller.signal, spawn: neverEnding });
  controller.abort();
  await assert.rejects(aborted, /aborted/i);
  assert.equal(killed, true);
});

test("serializes planner and implementer writers while allowing independent roles", async () => {
  const log = [];
  let release;
  const hold = new Promise((resolve) => { release = resolve; });
  const first = serializeWriters("planner", async () => { log.push("planner:start"); await hold; log.push("planner:end"); });
  const second = serializeWriters("implementer", async () => { log.push("implementer"); });
  const reader = serializeWriters("explorer", async () => { log.push("explorer"); });
  await reader;
  assert.deepEqual(log, ["planner:start", "explorer"]);
  release();
  await Promise.all([first, second]);
  assert.deepEqual(log, ["planner:start", "explorer", "planner:end", "implementer"]);
});
