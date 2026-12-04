import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// cross-spawn is a transitive dependency (via eslint, execa and
// @modelcontextprotocol/sdk). It carries the fix for
// GHSA-ghv9-86vm-4v8m, which affects versions < 7.1.0.
const FIXED = "7.1.0";
const VULNERABLE = "7.0.6";

const workspaceYaml = readFileSync(
  new URL("../../pnpm-workspace.yaml", import.meta.url),
  "utf8",
);
const lockfile = readFileSync(new URL("../../pnpm-lock.yaml", import.meta.url), "utf8");

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when pnpm-lock.yaml has a resolved package entry for name@version. */
function lockfileHasPackage(name: string, version: string): boolean {
  return new RegExp(`^  ${escapeRegExp(name)}@${escapeRegExp(version)}:`, "m").test(
    lockfile,
  );
}

test("cross-spawn is pinned to the CVE-fixed version", () => {
  assert.match(workspaceYaml, new RegExp(`^ {2}cross-spawn: ${escapeRegExp(FIXED)}$`, "m"));
  assert.ok(lockfileHasPackage("cross-spawn", FIXED));
  assert.ok(!lockfileHasPackage("cross-spawn", VULNERABLE));
});
