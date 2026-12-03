import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "vite-plus/test";

const reportScript = fileURLToPath(new URL("../demo/fixture-report.ts", import.meta.url));

function report(env?: NodeJS.ProcessEnv) {
  return execFileSync(process.execPath, [reportScript], { encoding: "utf8", env });
}

test("fixture-report ranks real candidates and explains a hidden synthetic decision", () => {
  const output = report();
  const { queue, decisions } = JSON.parse(output);
  expect(queue).toMatchObject([
    { id: "spec-uncited/review.empty", repo: "daybook", attention: "skim", kind: "finding" },
    { id: "todo/choose-the-first-day-of", repo: "daybook", attention: "decide", kind: "finding" },
  ]);
  expect(decisions).toEqual([
    {
      id: "todo/add-streak-reminders-to-the",
      decision: "reject",
      reason: "Keep the weekly review quiet; no reminders.",
    },
  ]);
  expect(
    report({
      ...process.env,
      GIT_DIR: "/not-the-fixture",
      GIT_INDEX_FILE: "/not-the-fixture/index",
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "commit.gpgSign",
      GIT_CONFIG_VALUE_0: "true",
      DATA: "/not-the-fixture",
    }),
  ).toBe(output);
});
