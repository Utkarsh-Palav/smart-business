import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Version = [number, number, number];

const manifest = JSON.parse(
  readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
) as { dependencies: Record<string, string> };

function minimumVersion(range: string | undefined): Version {
  const match = range ? /^[\^~]?(\d+)\.(\d+)\.(\d+)/.exec(range) : null;

  assert.ok(match, `Unsupported dependency range: ${range}`);

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function isAtLeast(actual: Version, minimum: Version): boolean {
  for (let index = 0; index < minimum.length; index += 1) {
    if (actual[index] !== minimum[index]) {
      return actual[index] > minimum[index];
    }
  }

  return true;
}

test("@neon/sdk is pinned at 7.20.0 and keeps the provisioning call sites", async () => {
  const pinned = minimumVersion(manifest.dependencies["@neon/sdk"]);

  assert.equal(
    isAtLeast(pinned, [7, 20, 0]),
    true,
    `expected @neon/sdk >= 7.20.0, found ${pinned.join(".")}`,
  );

  const sdk = await import("@neon/sdk");

  // 7.18.0 added scopedKeyProjectId and describeTransportFailure. The tenant
  // provider lists projects with an org-scoped key, so this surface matters.
  assert.equal(typeof sdk.scopedKeyProjectId, "function");
  assert.equal(typeof sdk.describeTransportFailure, "function");

  assert.equal(
    sdk.scopedKeyProjectId({
      message:
        'request is limited to project subject_project_id:"synthetic-project-000"',
    }),
    "synthetic-project-000",
  );

  const neon = sdk.createNeonClient({ apiKey: "synthetic-test-key" });

  // Every @neon/sdk operation used by lib/tenancy/provisioning/neon-provider.ts
  // must still be present after the 7.20.0 spec refresh.
  assert.equal(typeof neon.projects.createAndConnect, "function");
  assert.equal(typeof neon.projects.list, "function");
  assert.equal(typeof neon.branches.get, "function");
  assert.equal(typeof neon.branches.getDefault, "function");
  assert.equal(typeof neon.postgres.connectionString, "function");
  assert.equal(typeof neon.postgres.databases.create, "function");
  assert.equal(typeof neon.postgres.databases.list, "function");
});
