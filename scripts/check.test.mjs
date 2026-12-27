// The pinned rule sentences of scripts/check.mjs (EVE-713): taking one out of a skill makes the check fail.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const repo = new URL("..", import.meta.url).pathname;

function copyRepo() {
  const dir = mkdtempSync(join(tmpdir(), "everdict-plugins-"));
  for (const name of ["plugins", "pin", ".claude-plugin", ".agents"]) cpSync(join(repo, name), join(dir, name), { recursive: true });
  cpSync(join(repo, "scripts/check.mjs"), join(dir, "scripts/check.mjs"));
  return dir;
}

function runCheck(dir) {
  return spawnSync(process.execPath, [join(dir, "scripts/check.mjs")], { encoding: "utf8" });
}

// Replace `from` in a copy's file and run the check there.
function checkWithout(file, from, to = "") {
  const dir = copyRepo();
  try {
    const path = join(dir, "plugins/everdict", file);
    // The markdown wraps its lines; the check reads it with whitespace collapsed, so the test does too.
    const text = readFileSync(path, "utf8").replace(/\s+/g, " ");
    assert.ok(text.includes(from), `${file} no longer holds the text this test removes`);
    writeFileSync(path, text.replace(from, to));
    return runCheck(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("the repository as it stands passes", () => {
  const dir = copyRepo();
  try {
    const result = runCheck(dir);
    assert.equal(result.status, 0, result.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the Rules sentence about evolutions removed fails the check", () => {
  // Both copies of the sentence go (the Rules bullet and the head of "Fix through an evolution").
  const dir = copyRepo();
  try {
    const path = join(dir, "plugins/everdict/skills/everdict/SKILL.md");
    const text = readFileSync(path, "utf8").replace(/\s+/g, " ");
    writeFileSync(path, text.replaceAll("is solved through an evolution, whatever its size", "is solved"));
    const result = runCheck(dir);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /lacks the pinned sentence/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the exceptions sentence removed fails the check", () => {
  const result = checkWithout("skills/everdict/SKILL.md", "Being small, knowing the fix and being in a hurry are not exceptions.");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Being small, knowing the fix/);
});

const EXCEPTION =
  "The only exceptions are the owner saying in that conversation to put it in by hand, and a stalled landing the owner allowed.";

test("the owner-exception sentence removed from one of its two places fails the check", () => {
  // checkWithout replaces the first copy only, so the second stays and the check must still count two.
  const result = checkWithout("skills/everdict/SKILL.md", EXCEPTION);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /lacks the pinned sentence \(2x\): "The only exceptions are the owner saying/);
});

test("the owner-exception sentence removed from both places fails the check", () => {
  const dir = copyRepo();
  try {
    const path = join(dir, "plugins/everdict/skills/everdict/SKILL.md");
    const text = readFileSync(path, "utf8").replace(/\s+/g, " ");
    assert.equal(text.split(EXCEPTION).length - 1, 2, "the skill no longer holds the sentence twice");
    writeFileSync(path, text.replaceAll(EXCEPTION, ""));
    const result = runCheck(dir);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /lacks the pinned sentence \(2x\): "The only exceptions are the owner saying/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the small-defect destination removed fails the check", () => {
  const result = checkWithout("skills/everdict/references/issues.md", "Do not leave a defect a person could meet only in a comment or a report");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Do not leave a defect/);
});

test("the stale-copy warning removed from the setup skill fails the check", () => {
  const result = checkWithout("skills/setup/SKILL.md", "never renews itself", "stays put");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /never renews itself/);
});

for (const sentence of [
  "Load it every time, just before the issue is created, even when the `everdict` skill is already loaded.",
  "The same holds for an issue a script files and for a direct `POST /issues`.",
  "An issue left with no project or no assignee says why in the brief's `why`.",
]) {
  test(`the file-issue sentence removed fails the check: ${sentence}`, () => {
    const result = checkWithout("skills/file-issue/SKILL.md", sentence);
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`lacks the pinned sentence (1x): "${sentence}"`), result.stderr);
  });
}

for (const sentence of [
  "A shape that is not in the repository's real code and is **refused** is not a finding.",
  "It is still a finding when an accepted shape lets wrong code pass.",
  "It is still a finding when a right shape that is in the repository's real code is refused.",
  "It is still a finding when a shape outside the list passes without being refused",
]) {
  test(`the structure-check sentence removed fails the check: ${sentence}`, () => {
    const result = checkWithout("skills/everdict-review/references/findings.md", sentence);
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`lacks the pinned sentence (1x): "${sentence}"`), result.stderr);
  });
}

for (const [file, sentence] of [
  ["skills/everdict-review/SKILL.md", "do not raise again what is answered for that place or criterion, unless the landed code differs"],
  ["skills/everdict-review/references/findings.md", "is a finding only when the landed code differs from that answer"],
]) {
  test(`the answered-finding sentence removed fails the check: ${file}`, () => {
    const result = checkWithout(file, sentence);
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(`lacks the pinned sentence (1x): "${sentence}"`), result.stderr);
  });
}
