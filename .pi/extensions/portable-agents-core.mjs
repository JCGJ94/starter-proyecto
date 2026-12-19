import path from "node:path";
import fs from "node:fs";

export const MAX_TASK_LENGTH = 20_000;
export const MAX_STREAM_BYTES = 1024 * 1024;
export const MAX_FINAL_BYTES = 32 * 1024;
export const CHILD_TIMEOUT_MS = 5 * 60 * 1000;

const ROLE_TOOLS = Object.freeze({
  explorer: ["read", "grep", "find", "ls"],
  planner: ["read", "grep", "find", "ls", "edit", "write"],
  implementer: ["read", "grep", "find", "ls", "edit", "write", "bash"],
  verifier: ["read", "grep", "find", "ls", "bash"],
});
const ROLES = Object.keys(ROLE_TOOLS);

export function validateRequest(role, task) {
  if (!ROLES.includes(role)) throw new Error(`Unknown role; choose one of: ${ROLES.join(", " )}`);
  if (typeof task !== "string" || !task.trim()) throw new Error("Task must not be blank");
  const normalized = task.trim();
  if (normalized.length > MAX_TASK_LENGTH) throw new Error(`Task is too long (maximum ${MAX_TASK_LENGTH} characters)`);
  return { role, task: normalized };
}

export function getRoleTools(role) {
  if (!ROLE_TOOLS[role]) throw new Error(`Unknown role: ${role}`);
  return [...ROLE_TOOLS[role]];
}

export function getPiInvocation(args, {
  currentScript = process.argv[1], execPath = process.execPath, exists = fs.existsSync,
} = {}) {
  const isBunVirtualScript = currentScript?.startsWith("/$bunfs/root/");
  if (currentScript && !isBunVirtualScript && exists(currentScript)) {
    return { command: execPath, args: [currentScript, ...args] };
  }
  const execName = path.basename(execPath).toLowerCase();
  if (!/^(node|bun)(\.exe)?$/.test(execName)) return { command: execPath, args };
  return { command: "pi", args };
}

export function buildInvocation({ role, task, promptPath, model, currentScript, execPath, exists }) {
  const { role: validRole, task: validTask } = validateRequest(role, task);
  if (!path.isAbsolute(promptPath)) throw new Error("Role prompt path must be absolute");
  const args = [
    "--mode", "json", "-p", "--no-session", "--no-extensions", "--no-skills", "--no-prompt-templates",
    "--tools", getRoleTools(validRole).join(","), "--append-system-prompt", promptPath,
  ];
  if (typeof model === "string" && model.trim()) args.push("--model", model);
  args.push("--", `Task: ${validTask}`);
  return getPiInvocation(args, { currentScript, execPath, exists });
}

export function extractFinalText(lines) {
  const assistant = [];
  let settled = false;
  for (const line of lines) {
    if (!line.trim()) continue;
    let event;
    try { event = JSON.parse(line); }
    catch { throw new Error("Malformed JSON event from child Pi"); }
    if (event?.type === "message_end" && event.message?.role === "assistant") assistant.push(event.message);
    if (event?.type === "agent_settled") settled = true;
  }
  if (!settled) throw new Error("Child Pi did not report agent_settled");
  const message = assistant.at(-1);
  if (!message) throw new Error("Child Pi returned an empty response");
  if (["error", "aborted"].includes(message.stopReason)) throw new Error(`Child Pi failed (${message.stopReason})`);
  if (message.stopReason !== "stop") throw new Error(`Child Pi final assistant did not stop successfully (${message.stopReason ?? "missing stop reason"})`);
  const text = Array.isArray(message.content)
    ? message.content.filter((part) => part?.type === "text").map((part) => part.text).join("").trim()
    : "";
  if (!text) throw new Error("Child Pi returned an empty final response");
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length <= MAX_FINAL_BYTES) return text;
  const suffix = `\n[Final response truncated at ${MAX_FINAL_BYTES} bytes]`;
  let output = bytes.subarray(0, MAX_FINAL_BYTES - Buffer.byteLength(suffix, "utf8")).toString("utf8");
  while (Buffer.byteLength(output, "utf8") > MAX_FINAL_BYTES - Buffer.byteLength(suffix, "utf8")) output = output.slice(0, -1);
  return `${output}${suffix}`;
}

export function runChild({ command, args, cwd, signal, timeoutMs = CHILD_TIMEOUT_MS, maxOutputBytes = MAX_STREAM_BYTES, spawn }) {
  if (signal?.aborted) return Promise.reject(new Error("Child Pi was aborted"));
  return new Promise((resolve, reject) => {
    let child;
    let stdout = "";
    let stderr = "";
    let failure;
    let settled = false;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(forceKillTimer);
      signal?.removeEventListener("abort", onAbort);
      if (error) reject(error); else resolve(result);
    };
    let forceKillTimer;
    const terminate = (error) => {
      if (failure) return;
      failure = error;
      child?.kill("SIGTERM");
      forceKillTimer = setTimeout(() => { if (!settled) child?.kill("SIGKILL"); }, 1_000);
    };
    const onAbort = () => terminate(new Error("Child Pi was aborted"));
    const timer = setTimeout(() => terminate(new Error("Child Pi timed out")), timeoutMs);
    try {
      child = spawn(command, args, { cwd, shell: false, stdio: ["ignore", "pipe", "pipe"] });
      signal?.addEventListener("abort", onAbort, { once: true });
      if (signal?.aborted) onAbort();
      child.stdout.on("data", (chunk) => {
        const text = chunk.toString("utf8");
        if (Buffer.byteLength(stdout, "utf8") + Buffer.byteLength(text, "utf8") > maxOutputBytes) {
          terminate(new Error("Child Pi stdout exceeded output limit"));
          return;
        }
        stdout += text;
      });
      child.stderr.on("data", (chunk) => {
        const text = chunk.toString("utf8");
        if (Buffer.byteLength(stderr, "utf8") + Buffer.byteLength(text, "utf8") > maxOutputBytes) {
          terminate(new Error("Child Pi stderr exceeded output limit"));
          return;
        }
        stderr += text;
      });
      child.once("error", (error) => finish(new Error(`Could not start child Pi: ${error.message}`)));
      child.once("close", (code) => {
        if (failure) return finish(failure);
        if (code !== 0) return finish(new Error(`Child Pi exited with code ${code}; ${stderr.slice(-4000)}`));
        finish(undefined, { stdout, stderr, code });
      });
    } catch (error) { finish(error); }
  });
}

let writerQueue = Promise.resolve();
export function serializeWriters(role, operation) {
  if (role !== "planner" && role !== "implementer") return Promise.resolve().then(operation);
  const current = writerQueue.then(operation, operation);
  writerQueue = current.then(() => undefined, () => undefined);
  return current;
}
