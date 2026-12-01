import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { VERSION, run } from "../src/cli.js";

type Case = {
  name: string;
  args: string[];
  exit: number;
  stdout?: string;
  json?: unknown;
  error?: string;
};

// The same cases the Python command passes (decisión 0002).
const shared = JSON.parse(
  readFileSync(
    new URL("../../../conformance/cli.json", import.meta.url),
    "utf8",
  ),
) as { cases: Case[] };

function call(args: string[]) {
  let stdout = "";
  let stderr = "";
  const exit = run(args, {
    out: (text) => (stdout += `${text}\n`),
    err: (text) => (stderr += `${text}\n`),
  });
  return { exit, stdout, stderr };
}

describe("command line, shared cases", () => {
  it.each(shared.cases.map((c) => [c.name, c] as const))("%s", (_, c) => {
    const { exit, stdout, stderr } = call(c.args);
    expect(exit).toBe(c.exit);
    if (c.stdout !== undefined) expect(stdout).toBe(c.stdout);
    if (c.json !== undefined) expect(JSON.parse(stdout)).toEqual(c.json);
    if (c.error !== undefined)
      expect(stderr).toMatch(new RegExp(`^plazos-es: ${c.error}: `));
    if (c.exit === 2) expect(stderr).toContain("Usage: plazos-es");
  });
});

describe("command line", () => {
  it("prints its version, the package's", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    expect(VERSION).toBe(manifest.version);
    expect(call(["--version"]).stdout).toBe(`${VERSION}\n`);
  });

  it("prints the help", () => {
    const { exit, stdout } = call(["--help"]);
    expect(exit).toBe(0);
    expect(stdout).toContain("--territory");
  });
});
