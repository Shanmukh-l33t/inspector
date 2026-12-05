import { describe, it, expect } from "vitest";
import { runMcp } from "./helpers/mcp-runner.js";

/**
 * Every refusal of the command line itself carries envelope code `usage`
 * (#3138), whichever flag spelled the input. One row per refusal path, so a
 * new plain `throw new Error(...)` on a usage path cannot quietly revert to
 * the catch-all `error`. All of these are refused before any daemon is reached.
 */
const refusals: Array<[string, string[]]> = [
  [
    "--tool-args-json not JSON",
    ["tools/call", "echo", "--tool-args-json", "{"],
  ],
  [
    "--tool-args-json not an object",
    ["tools/call", "echo", "--tool-args-json", "[1]"],
  ],
  [
    "--tool-args-json non-finite",
    ["tools/call", "echo", "--tool-args-json", '{"a":1e400}'],
  ],
  ["inline JSON not JSON", ["tools/call", "echo", "{"]],
  ["inline JSON with more arguments", ["tools/call", "echo", "{}", "a:=1"]],
  ["key without :=", ["tools/call", "echo", "a=1"]],
  ["key:= without a key", ["tools/call", "echo", ":=1"]],
  [
    "mixed argument styles",
    ["tools/call", "echo", "a:=1", "--tool-args-json", "{}"],
  ],
  ["--metadata without =", ["tools/list", "--metadata", "novalue"]],
  ["bad --format", ["tools/list", "--format", "xml"]],
  ["bad --transport", ["connect", "--transport", "carrier"]],
  ["bad --connect-timeout", ["tools/list", "--connect-timeout", "-1"]],
  ["bad --era", ["connect", "--era", "ancient"]],
  ["bad --elicit", ["connect", "--elicit", "maybe"]],
  ["bad log level", ["logging/setLevel", "loud"]],
  ["unknown command", ["not-a-command"]],
  ["unknown option", ["tools/list", "--no-such-flag"]],
];

describe("command-line refusals carry code usage (#3138)", () => {
  it.each(refusals)("%s", async (_name, argv) => {
    const result = await runMcp(argv, { timeout: 20000 });
    expect(result.exitCode).toBe(1);
    const lastLine = result.stderr.trim().split("\n").at(-1)!;
    expect(JSON.parse(lastLine).error.code).toBe("usage");
  });
});
