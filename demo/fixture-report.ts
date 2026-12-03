import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ATTENTION, loadBlueprints } from "../src/blueprints.ts";
import { listed } from "../src/list.ts";
import { git } from "../src/run.ts";
import { readDecisions, recordDecisions } from "../src/store.ts";

const dist = new URL("./dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
const repo = mkdtempSync(fileURLToPath(new URL("fixture-", dist)));
const date = "2026-01-01T12:00:00Z";
try {
  // Don't inherit Git targeting, user config, credentials, or access to any Git transport.
  process.env = {
    PATH: process.env.PATH ?? "",
    SystemRoot: process.env.SystemRoot ?? "",
    HOME: repo,
    XDG_CONFIG_HOME: repo,
    TMPDIR: repo,
    TMP: repo,
    TEMP: repo,
    GIT_CONFIG_GLOBAL: join(repo, "no-gitconfig"),
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_ALLOW_PROTOCOL: "",
    GIT_AUTHOR_NAME: "Daybook fixture",
    GIT_AUTHOR_EMAIL: "fixture@example.invalid",
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: "Daybook fixture",
    GIT_COMMITTER_EMAIL: "fixture@example.invalid",
    GIT_COMMITTER_DATE: date,
  };
  mkdirSync(join(repo, "spec"));
  for (const file of ["TODO.md", "spec/review.md"]) {
    copyFileSync(new URL(`fixture/${file}`, import.meta.url), join(repo, file));
  }
  git(repo, ["init", "-q", "--template=", "--initial-branch=main"]);
  git(repo, ["add", "--", "TODO.md", "spec/review.md"]);
  git(repo, ["commit", "-qm", "Seed Daybook fixture"]);
  const rejectedPath = "add-streak-reminders-to-the";
  recordDecisions(repo, [
    {
      id: `todo/${rejectedPath}`,
      path: rejectedPath,
      decision: "reject",
      reason: "Keep the weekly review quiet; no reminders.",
      commit: git(repo, ["rev-parse", "HEAD"]),
      date,
      source: "chat",
    },
  ]);

  // Only built-in finders for local, read-only spec citations and TODOs are called here.
  const blueprints = loadBlueprints().filter(({ name }) => ["spec-uncited", "todo"].includes(name));
  const queue = [];
  for (const { name, done } of blueprints) {
    const { candidates, errors } = await listed(repo, "Daybook", { blueprint: name });
    if (errors.length) throw new Error(errors.join("\n"));
    queue.push(...candidates.map((candidate) => ({ ...candidate, repo: "daybook", done })));
  }
  queue.sort((a, b) => ATTENTION.indexOf(a.attention) - ATTENTION.indexOf(b.attention));
  const decisions = readDecisions(repo).map(({ id, decision, reason }) => ({
    id,
    decision,
    reason,
  }));
  console.log(JSON.stringify({ queue, decisions }, null, 2));
} finally {
  rmSync(repo, { recursive: true, force: true });
}
