// Tests of the everdict-review skill's check of REVIEW.json (run by `node --test`, and by scripts/gates/check.sh).
// The examples in references/review-json.md are the fixtures: the check must accept them and refuse each way of
// getting them wrong that has happened or can.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

const skill = new URL("../plugins/everdict/skills/everdict-review/", import.meta.url);
const script = new URL("scripts/check-review-json.mjs", skill).pathname;
const {
  checkReview, OUTCOMES, KINDS, SEVERITIES, CRITICAL_REASONS, GAP_KINDS,
} = await import(script);

const doc = readFileSync(new URL("references/review-json.md", skill), "utf8");
const examples = [...doc.matchAll(/```json\n([\s\S]*?)\n```/g)].map((match) => JSON.parse(match[1]));
const skillText = readFileSync(new URL("SKILL.md", skill), "utf8");

const clone = (value) => structuredClone(value);
const nothing = () => clone(examples[0]);
const problems = () => clone(examples[1]);
const errorsOf = (review) => checkReview(review).errors;
const refused = (review, ...parts) => {
  const errors = errorsOf(review);
  assert.ok(errors.length > 0, "expected the file to be refused");
  for (const part of parts) assert.ok(errors.some((line) => line.includes(part)), `no error names ${part}: ${errors.join(" | ")}`);
};

test("review-json.md holds the two examples", () => {
  assert.equal(examples.length, 2);
  assert.equal(examples[0].stage1.outcome, "pass");
  assert.equal(examples[1].stage1.outcome, "problems");
});

test("the good examples pass, with no warning", () => {
  for (const example of examples) assert.deepEqual(checkReview(example), { errors: [], warnings: [] });
});

test("outcome 'findings' is refused, naming the field and the two values (EVE-603's file)", () => {
  const review = problems();
  review.stage1.outcome = "findings";
  refused(review, "stage1.outcome", '"pass", "problems"', '"findings"');
});

test("a missing outcome is refused", () => {
  const review = problems();
  delete review.stage1.outcome;
  refused(review, "stage1.outcome");
});

test("a field the shape does not name is warned about, not refused: the api ignores it ('number' on a finding, EVE-603's file)", () => {
  const review = problems();
  review.stage1.findings[0].number = 1;
  review.stage2.extra = true;
  const { errors, warnings } = checkReview(review);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 2);
  assert.ok(warnings.some((line) => line.includes("stage1.findings[0].number")));
  assert.ok(warnings.some((line) => line.includes("stage2.extra")));
});

test("a finding's optional repository is text or null; anything else is refused", () => {
  for (const repository of ["everdict-api", null]) {
    const review = problems();
    review.stage1.findings[0].repository = repository;
    assert.deepEqual(checkReview(review), { errors: [], warnings: [] });
  }
  const review = problems();
  review.stage1.findings[0].repository = 7;
  refused(review, "stage1.findings[0].repository");
});

test("a typo in kind, severity, criticalReason or a gap kind is refused, naming the field", () => {
  let review = problems();
  review.stage1.findings[1].kind = "edgecase";
  refused(review, "stage1.findings[1].kind", '"edgecase"');

  review = problems();
  review.stage1.findings[1].severity = "high";
  refused(review, "stage1.findings[1].severity");

  review = problems();
  review.stage1.findings[0].criticalReason = "contracts";
  refused(review, "stage1.findings[0].criticalReason");

  review = problems();
  review.stage2.harnessGaps[0].kind = "missing-rules";
  refused(review, "stage2.harnessGaps[0].kind");
});

test("a value in the wrong case is refused", () => {
  const review = problems();
  review.stage1.findings[0].severity = "Critical";
  refused(review, "stage1.findings[0].severity");
});

test("every listed value passes, so the lists and the doc agree", () => {
  for (const kind of KINDS) {
    const review = problems();
    review.stage1.findings[1].kind = kind;
    assert.deepEqual(errorsOf(review), [], kind);
  }
  for (const severity of ["major", "minor"]) {
    const review = problems();
    review.stage1.findings[1].severity = severity;
    assert.deepEqual(errorsOf(review), [], severity);
  }
  for (const reason of CRITICAL_REASONS) {
    const review = problems();
    review.stage1.findings[0].criticalReason = reason;
    assert.deepEqual(errorsOf(review), [], reason);
  }
  for (const kind of GAP_KINDS) {
    const review = problems();
    review.stage2.harnessGaps[0].kind = kind;
    assert.deepEqual(errorsOf(review), [], kind);
  }
});

test("a critical finding without criticalReason is readable (the api takes none) but warned about", () => {
  for (const drop of [(finding) => delete finding.criticalReason, (finding) => { finding.criticalReason = null; }]) {
    const review = problems();
    drop(review.stage1.findings[0]);
    const { errors, warnings } = checkReview(review);
    assert.deepEqual(errors, []);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /stage1\.findings\[0\]\.criticalReason/);
  }
});

test("criticalReason on a finding that is not critical is refused; null there is readable", () => {
  const review = problems();
  review.stage1.findings[1].criticalReason = "security";
  refused(review, "stage1.findings[1].criticalReason", "only goes with");
  review.stage1.findings[1].criticalReason = null;
  assert.deepEqual(checkReview(review), { errors: [], warnings: [] });
});

test("line must be a positive whole number, or null for the whole file", () => {
  const whole = problems();
  whole.stage1.findings[0].line = null;
  assert.deepEqual(errorsOf(whole), []);
  for (const line of ["58", 0, -3, 1.5, undefined]) {
    const review = problems();
    review.stage1.findings[0].line = line;
    refused(review, "stage1.findings[0].line");
  }
});

test("a missing or non-text file, what, why or fix is refused; an empty text is readable (the api takes any string)", () => {
  for (const field of ["file", "what", "why", "fix"]) {
    let review = problems();
    review.stage1.findings[2][field] = "";
    assert.deepEqual(errorsOf(review), [], field);
    review = problems();
    delete review.stage1.findings[2][field];
    refused(review, `stage1.findings[2].${field}`);
    review = problems();
    review.stage1.findings[2][field] = 5;
    refused(review, `stage1.findings[2].${field}`);
  }
});

test("pass with findings is refused", () => {
  const review = nothing();
  review.stage1.findings = clone(problems().stage1.findings);
  refused(review, "stage1.findings", "pass");
});

test("pass with a stage2 is refused; stage2 missing is readable, as null (the api reads both alike)", () => {
  let review = nothing();
  review.stage2 = { harnessGaps: [], plainMistakes: [] };
  refused(review, "stage2", "null");
  review = nothing();
  delete review.stage2;
  assert.deepEqual(errorsOf(review), []);
  review = problems();
  delete review.stage2;
  assert.deepEqual(errorsOf(review), []);
  review.stage2 = "none";
  refused(review, "stage2");
});

test("problems with no finding is refused", () => {
  const review = nothing();
  review.stage1.outcome = "problems";
  refused(review, "stage1.findings", "at least one");
});

test("problems with stage2 null or left out is readable but warned about: stage 2 was skipped (EVE-1159, F4)", () => {
  for (const skip of [(review) => { review.stage2 = null; }, (review) => delete review.stage2]) {
    const review = problems();
    skip(review);
    const { errors, warnings } = checkReview(review);
    assert.deepEqual(errors, []);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /^stage2: .*noGapWhy/);
  }
});

test("pass with stage2 null or left out has no warning (F5)", () => {
  for (const skip of [(review) => { review.stage2 = null; }, (review) => delete review.stage2]) {
    const review = nothing();
    skip(review);
    assert.deepEqual(checkReview(review), { errors: [], warnings: [] });
  }
});

test("no gap with no noGapWhy is readable but warned about; noGapWhy says it, and must be a text", () => {
  const review = problems();
  review.stage2.harnessGaps = [];
  const { errors, warnings } = checkReview(review);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /stage2\.noGapWhy/);
  review.stage2.noGapWhy = "The runs behind the findings are missing.";
  assert.deepEqual(checkReview(review), { errors: [], warnings: [] });
  review.stage2.noGapWhy = 3;
  refused(review, "stage2.noGapWhy");
});

test("plainMistakes that is no whole number from 1 is refused; one past the findings is warned about (the api drops it)", () => {
  for (const number of [0, -1, 1.5, "2", null]) {
    const review = problems();
    review.stage2.plainMistakes = [2, number];
    refused(review, "stage2.plainMistakes[1]");
  }
  const review = problems();
  review.stage2.plainMistakes = [2, 4];
  const { errors, warnings } = checkReview(review);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /stage2\.plainMistakes\[1\]/);
});

test("a harness gap needs evidence, repository, harnessFile and proposal; evidence may be empty and may hold numbers", () => {
  for (const field of ["repository", "harnessFile", "proposal", "evidence"]) {
    const review = problems();
    delete review.stage2.harnessGaps[0][field];
    refused(review, `stage2.harnessGaps[0].${field}`);
  }
  for (const evidence of [[], [2, "run-1"]]) {
    const review = problems();
    review.stage2.harnessGaps[0].evidence = evidence;
    assert.deepEqual(checkReview(review), { errors: [], warnings: [] });
  }
  const review = problems();
  review.stage2.harnessGaps[0].evidence = [{ id: 1 }];
  refused(review, "stage2.harnessGaps[0].evidence[0]");
  review.stage2.harnessGaps[0].evidence = "run-1";
  refused(review, "stage2.harnessGaps[0].evidence");
});

test("more than 50 gaps or 20 evidence items warns and still passes", () => {
  const gaps = problems();
  gaps.stage2.harnessGaps = Array.from({ length: 51 }, () => clone(gaps.stage2.harnessGaps[0]));
  let result = checkReview(gaps);
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /stage2\.harnessGaps/);

  const evidence = problems();
  evidence.stage2.harnessGaps[0].evidence = Array.from({ length: 21 }, (_, at) => `run-${at}`);
  result = checkReview(evidence);
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /evidence/);
});

test("a text over 4000 characters, or more than 50 findings, warns and still passes", () => {
  const review = problems();
  review.stage1.findings[0].why = "x".repeat(4001);
  let result = checkReview(review);
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /stage1\.findings\[0\]\.why/);

  const many = problems();
  many.stage1.findings = Array.from({ length: 51 }, () => clone(many.stage1.findings[1]));
  many.stage2 = { harnessGaps: [], plainMistakes: [], noGapWhy: "Small slips, each seen once." };
  result = checkReview(many);
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 1);
});

test("an old file with none of the new fields is readable, with a missing title warned about on each finding and gap (F1)", () => {
  const review = problems();
  for (const finding of review.stage1.findings) delete finding.title;
  for (const gap of review.stage2.harnessGaps) {
    delete gap.title;
    delete gap.prevents;
    delete gap.repeats;
  }
  const { errors, warnings } = checkReview(review);
  assert.deepEqual(errors, []);
  assert.deepEqual(
    warnings.map((line) => line.split(":")[0]),
    ["stage1.findings[0].title", "stage1.findings[1].title", "stage1.findings[2].title", "stage2.harnessGaps[0].title"],
  );
});

test("the problems example writes every new field (F2)", () => {
  const { stage1, stage2 } = problems();
  for (const finding of stage1.findings) assert.equal(typeof finding.title, "string");
  for (const gap of stage2.harnessGaps) {
    assert.equal(typeof gap.title, "string");
    assert.ok(gap.prevents.length > 0);
    assert.ok(gap.repeats.length > 0);
  }
});

const warnedOnce = (review, path) => {
  const { errors, warnings } = checkReview(review);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 1, warnings.join(" | "));
  assert.ok(warnings[0].startsWith(`${path}:`), warnings[0]);
};

test("a title that is empty, over 60 characters or no text is warned about, never refused", () => {
  const exact = problems();
  exact.stage1.findings[0].title = "x".repeat(60);
  assert.deepEqual(checkReview(exact), { errors: [], warnings: [] });
  for (const title of [null, "", "  ", "x".repeat(61), 7, ["a"]]) {
    let review = problems();
    review.stage1.findings[0].title = title;
    warnedOnce(review, "stage1.findings[0].title");
    review = problems();
    review.stage2.harnessGaps[0].title = title;
    warnedOnce(review, "stage2.harnessGaps[0].title");
  }
});

test("prevents naming a finding that is not there is warned about, exit 0 (F3)", () => {
  const review = problems();
  review.stage1.findings.length = 2;
  review.stage2.plainMistakes = [2];
  review.stage2.harnessGaps[0].prevents = [3];
  warnedOnce(review, "stage2.harnessGaps[0].prevents[0]");
  const file = join(mkdtempSync(join(tmpdir(), "review-json-prevents-")), "REVIEW.json");
  writeFileSync(file, JSON.stringify(review));
  const run = spawnSync(process.execPath, [script, file], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stderr, /warning: stage2\.harnessGaps\[0\]\.prevents\[0\]/);
});

test("prevents that overlaps plainMistakes, or is no list of finding numbers, is warned about", () => {
  let review = problems();
  review.stage2.harnessGaps[0].prevents = [1, 2];
  warnedOnce(review, "stage2.harnessGaps[0].prevents[1]");
  for (const prevents of [1, "1", {}]) {
    review = problems();
    review.stage2.harnessGaps[0].prevents = prevents;
    warnedOnce(review, "stage2.harnessGaps[0].prevents");
  }
  for (const number of ["1", 0, 1.5, null]) {
    review = problems();
    review.stage2.harnessGaps[0].prevents = [number];
    warnedOnce(review, "stage2.harnessGaps[0].prevents[0]");
  }
});

test("repeats that is no list of issue identifiers is warned about; an empty one or none is not", () => {
  for (const repeats of [[], undefined]) {
    const review = problems();
    review.stage2.harnessGaps[0].repeats = repeats;
    assert.deepEqual(checkReview(review), { errors: [], warnings: [] });
  }
  for (const repeats of ["EVE-876", 3]) {
    const review = problems();
    review.stage2.harnessGaps[0].repeats = repeats;
    warnedOnce(review, "stage2.harnessGaps[0].repeats");
  }
  for (const item of [876, "", null]) {
    const review = problems();
    review.stage2.harnessGaps[0].repeats = [item];
    warnedOnce(review, "stage2.harnessGaps[0].repeats[0]");
  }
});

test("something that is not the one object is refused", () => {
  for (const value of [null, [], "pass", 3, {}]) refused(value);
  refused({ stage1: "pass", stage2: null }, "stage1");
});

test("SKILL.md names every value the check accepts, and the script by its path", () => {
  for (const value of [...OUTCOMES, ...KINDS, ...SEVERITIES, ...CRITICAL_REASONS, ...GAP_KINDS]) {
    assert.ok(skillText.includes(`\`${value}\``), `SKILL.md does not name \`${value}\``);
  }
  assert.ok(skillText.includes("scripts/check-review-json.mjs"));
});

test("the command line: exit 0 on a good file, 1 with the wrong fields printed, 2 on what is not JSON or not there", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-json-"));
  const run = (file) => spawnSync(process.execPath, [script, file], { encoding: "utf8" });
  const write = (name, content) => {
    const path = join(dir, name);
    writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
    return path;
  };

  const good = run(write("good.json", examples[1]));
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /ok/);

  const wrong = problems();
  wrong.stage1.outcome = "findings";
  wrong.stage1.findings[0].line = "58";
  const bad = run(write("bad.json", wrong));
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /stage1\.outcome/);
  assert.match(bad.stderr, /stage1\.findings\[0\]\.line/);

  assert.equal(run(write("broken.json", "{ not json")).status, 2);
  const huge = problems();
  huge.stage1.findings[0].why = "x".repeat(2_000_001);
  const tooBig = run(write("huge.json", huge));
  assert.equal(tooBig.status, 1, "the api refuses a file over 2,000,000 characters");
  assert.match(tooBig.stderr, /2000000/);
  assert.equal(run(join(dir, "absent.json")).status, 2);

  const inDir = spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });
  assert.equal(inDir.status, 2, "no argument reads REVIEW.json in the current directory");
  write("REVIEW.json", examples[0]);
  assert.equal(spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" }).status, 0);
});

test("run through a symlink to the script folder, a wrong file still exits 1 with the wrong fields printed, never a silent 0", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-json-link-"));
  const link = join(dir, "skill-scripts");
  symlinkSync(dirname(script), link, "dir");
  const wrong = problems();
  wrong.stage1.outcome = "findings";
  const file = join(dir, "bad.json");
  writeFileSync(file, JSON.stringify(wrong));

  const viaFolder = spawnSync(process.execPath, [join(link, "check-review-json.mjs"), file], { encoding: "utf8" });
  assert.equal(viaFolder.status, 1, `exit ${viaFolder.status}, stdout ${viaFolder.stdout}`);
  assert.match(viaFolder.stderr, /stage1\.outcome/);

  const fileLink = join(dir, "check.mjs");
  symlinkSync(script, fileLink, "file");
  const viaFile = spawnSync(process.execPath, [fileLink, file], { encoding: "utf8" });
  assert.equal(viaFile.status, 1);
  assert.match(viaFile.stderr, /stage1\.outcome/);

  const good = join(dir, "good.json");
  writeFileSync(good, JSON.stringify(examples[1]));
  const ok = spawnSync(process.execPath, [join(link, "check-review-json.mjs"), good], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /ok/, "a pass says so: no output with exit 0 is the failure this test guards");
});
