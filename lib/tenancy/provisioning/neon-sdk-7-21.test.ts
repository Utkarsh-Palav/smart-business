import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import test from "node:test";

type Version = [number, number, number];

const manifest = JSON.parse(
  readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
) as { dependencies: Record<string, string> };

function parseVersion(value: string | undefined): Version {
  const match = value ? /^[\^~]?(\d+)\.(\d+)\.(\d+)/.exec(value) : null;

  assert.ok(match, `Unsupported version: ${value}`);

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

function installedVersion(): Version {
  const require = createRequire(import.meta.url);
  const entry = require.resolve("@neon/sdk");
  const packageJson = JSON.parse(
    readFileSync(join(dirname(dirname(entry)), "package.json"), "utf8"),
  ) as { version: string };

  return parseVersion(packageJson.version);
}

test("@neon/sdk is pinned at 7.21.0 and keeps the provisioning call sites", async () => {
  const pinned = parseVersion(manifest.dependencies["@neon/sdk"]);

  assert.equal(
    isAtLeast(pinned, [7, 21, 0]),
    true,
    `expected @neon/sdk >= 7.21.0, found ${pinned.join(".")}`,
  );

  const installed = installedVersion();

  assert.equal(
    isAtLeast(installed, [7, 21, 0]),
    true,
    `expected installed @neon/sdk >= 7.21.0, found ${installed.join(".")}`,
  );

  const sdk = await import("@neon/sdk");
  const neon = sdk.createNeonClient({ apiKey: "synthetic-test-key" });

  // Every @neon/sdk operation used by lib/tenancy/provisioning/neon-provider.ts
  // must still be present after the 7.21.0 release.
  assert.equal(typeof neon.projects.createAndConnect, "function");
  assert.equal(typeof neon.projects.list, "function");
  assert.equal(typeof neon.branches.get, "function");
  assert.equal(typeof neon.branches.getDefault, "function");
  assert.equal(typeof neon.postgres.connectionString, "function");
  assert.equal(typeof neon.postgres.databases.create, "function");
  assert.equal(typeof neon.postgres.databases.list, "function");
});
