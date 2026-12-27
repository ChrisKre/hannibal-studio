import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { missingIssue } from "../src/check/names-issue.ts";

const pr = (body: string | null, ...labels: string[]) => ({ number: 90, body, labels: labels.map((name) => ({ name })) });

test("a pull request names its issue, by number or by address", () => {
  for (const body of ["Closes #12.", "Part of #499 and #503.", "([#501](https://github.com/o/r/issues/501))", "see https://github.com/o/r/issues/7"]) assert.equal(missingIssue(pr(body)), undefined, body);
});

test("a body without an issue is refused: empty, the bare template, itself, another pull request, a colour", () => {
  for (const body of [null, "", "Closes #N, or Part of #N when the issue goes on", "This is #90", "Follows PR #88", "https://github.com/o/r/pull/88", "<!-- Closes #12 -->", "the green #5d3f74"]) assert.match(missingIssue(pr(body)) ?? "", /names no issue/, String(body));
});

test("the scheduled routines are let through", () => {
  assert.equal(missingIssue(pr("Tonight's facts", "routine")), undefined);
});

test("the command answers with its exit code, as CI needs it", () => {
  const run = (body: string) => spawnSync(process.execPath, [join(import.meta.dirname, "..", "src", "cli", "studio.ts"), "names-issue"], { input: JSON.stringify(pr(body)), encoding: "utf8" });
  assert.equal(run("Closes #12").status, 0);
  const no = run("nothing");
  assert.equal(no.status, 1);
  assert.match(no.stdout, /names no issue/);
});
