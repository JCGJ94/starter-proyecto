import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import {
  buildInvocation,
  CHILD_TIMEOUT_MS,
  extractFinalText,
  runChild,
  serializeWriters,
  validateRequest,
} from "./portable-agents-core.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const Role = Type.Union([
  Type.Literal("explorer"), Type.Literal("planner"), Type.Literal("implementer"), Type.Literal("verifier"),
]);
const Parameters = Type.Object({
  role: Role,
  task: Type.String({ description: "A bounded task for the selected specialist" }),
});

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "project_subagent",
    label: "Project subagent",
    description: [
      "Launch one real child Pi process using a project role prompt and fixed project working directory.",
      "Roles: explorer (read-only tools), planner (read/edit/write), implementer (read/edit/write/bash), verifier (read/bash).",
      "Bash can mutate files or perform other side effects; role allowlists are not a sandbox, path confinement, human-approval control, or process-independent writer lock.",
    ].join(" "),
    parameters: Parameters,
    async execute(_toolCallId, params, signal, _onUpdate, ctx) {
      try {
        const { role, task } = validateRequest(params.role, params.task);
        const promptPath = path.resolve(projectRoot, ".pi", "agents", `${role}.md`);
        if (!path.isAbsolute(promptPath) || !fs.statSync(promptPath).isFile()) {
          throw new Error(`Missing project role prompt: ${promptPath}`);
        }
        const model = ctx.model ? `${ctx.model.provider}/${ctx.model.id}` : undefined;
        const invocation = buildInvocation({ role, task, promptPath, model });
        const output = await serializeWriters(role, async () => {
          const child = await runChild({
            ...invocation,
            cwd: projectRoot,
            signal,
            timeoutMs: CHILD_TIMEOUT_MS,
            spawn,
          });
          return extractFinalText(child.stdout.split("\n"));
        });
        return { content: [{ type: "text", text: output }], details: undefined };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `project_subagent failed: ${message}` }], details: undefined, isError: true };
      }
    },
  });
}
