import { describe, it, expect } from "vitest";
import { getTestMcpServerCommand } from "@modelcontextprotocol/inspector-test-server";
import { runCli } from "./helpers/cli-runner.js";

/**
 * Every refusal of the command line itself carries envelope code `usage`
 * (#3138), whichever flag spelled the input. One row per refusal path, so a
 * new plain `throw new Error(...)` on a usage path cannot quietly revert to
 * the catch-all `error`.
 */
const SERVER = ["--server-url", "http://127.0.0.1:1/mcp"];
const CALL = ["--cli", "--method", "tools/call", "--tool-name", "echo"];

const refusals: Array<[string, string[]]> = [
  ["--tool-arg without =", [...SERVER, ...CALL, "--tool-arg", "novalue"]],
  ["--metadata non-finite", [...SERVER, ...CALL, "--metadata", "a=1e400"]],
  [
    "--metadata imprecise integer",
    [...SERVER, ...CALL, "--metadata", "a=9007199254740993"],
  ],
  ["--tool-args-json not JSON", [...SERVER, ...CALL, "--tool-args-json", "{"]],
  [
    "--tool-args-json not an object",
    [...SERVER, ...CALL, "--tool-args-json", "[1]"],
  ],
  [
    "--tool-args-json non-finite",
    [...SERVER, ...CALL, "--tool-args-json", '{"a":1e400}'],
  ],
  [
    "--tool-args-json imprecise integer",
    [...SERVER, ...CALL, "--tool-args-json", '{"a":9007199254740993}'],
  ],
  [
    "--tool-args-json with --tool-arg",
    [...SERVER, ...CALL, "--tool-args-json", "{}", "--tool-arg", "a=1"],
  ],
  ["--metadata without =", [...SERVER, ...CALL, "--metadata", "novalue"]],
  [
    "bad --log-level",
    [...SERVER, "--cli", "--method", "tools/list", "--log-level", "loud"],
  ],
  [
    "bad --transport",
    [...SERVER, "--cli", "--method", "tools/list", "--transport", "carrier"],
  ],
  [
    "bad --format",
    [...SERVER, "--cli", "--method", "tools/list", "--format", "xml"],
  ],
  [
    "bad --connect-timeout",
    [...SERVER, "--cli", "--method", "tools/list", "--connect-timeout", "-1"],
  ],
  [
    "bad --wait-for-auth",
    [...SERVER, "--cli", "--method", "tools/list", "--wait-for-auth", "0"],
  ],
  [
    "bad --output-format",
    [
      ...SERVER,
      "--cli",
      "--method",
      "tools/list",
      "--output",
      "o.json",
      "--output-format",
      "xml",
    ],
  ],
  [
    "--output-format without --output",
    [...SERVER, "--cli", "--method", "tools/list", "--output-format", "json"],
  ],
  ["bad --load-steps", [...SERVER, ...CALL, "--load", "--load-steps", "abc"]],
  [
    "bad --load-max-error-rate",
    [...SERVER, ...CALL, "--load", "--load-max-error-rate", "5"],
  ],
  ["missing --method", [...SERVER, "--cli"]],
  ["unsupported --method", [...SERVER, "--cli", "--method", "nope/nope"]],
  [
    "conflicting --relogin flags",
    [
      ...SERVER,
      "--cli",
      "--method",
      "tools/list",
      "--relogin",
      "--stored-auth-only",
    ],
  ],
  [
    "--strict outside tools/list",
    [...SERVER, "--cli", "--method", "tools/call", "--strict"],
  ],
  [
    "--require-digests without --verify",
    [...SERVER, "--cli", "--method", "tools/list", "--require-digests"],
  ],
  [
    "flag for another method",
    [...SERVER, "--cli", "--method", "tools/list", "--tool-name", "echo"],
  ],
  [
    "unsupported URL scheme",
    ["--cli", "--server-url", "ftp://x/mcp", "--method", "tools/list"],
  ],
  ["commander option without value", [...SERVER, "--cli", "--method"]],
];

describe("command-line refusals carry code usage (#3138)", () => {
  it.each(refusals)("%s", async (_name, argv) => {
    const result = await runCli(argv);
    expect(result.exitCode).toBe(1);
    const lastLine = result.stderr.trim().split("\n").at(-1)!;
    expect(JSON.parse(lastLine).error.code).toBe("usage");
  });
});

describe("refusals found only once connected carry code usage (#3138)", () => {
  it.each([
    ["tools/call without --tool-name", ["--method", "tools/call"]],
    ["resources/read without --uri", ["--method", "resources/read"]],
  ])("%s", async (_name, argv) => {
    const { command, args } = getTestMcpServerCommand();
    const result = await runCli([command, ...args, "--cli", ...argv]);
    expect(result.exitCode).toBe(1);
    const lastLine = result.stderr.trim().split("\n").at(-1)!;
    expect(JSON.parse(lastLine).error.code).toBe("usage");
  });
});
